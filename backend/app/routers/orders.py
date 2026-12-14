from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from ..database import get_db
from ..deps import get_current_user, require_admin
from ..models import CartItem, Order, OrderItem, Product, User
from ..schemas import AdminOrderOut, CheckoutIn, OrderOut, StatusIn
from .cart import shipping_for

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place_order(data: CheckoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = db.scalars(select(CartItem).where(CartItem.user_id == user.id).order_by(CartItem.id)).all()
    if not cart:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Your cart is empty.")
    # Lock product rows (ordered by id to avoid deadlocks) so concurrent checkouts can't oversell.
    products = {
        p.id: p
        for p in db.scalars(
            select(Product).where(Product.id.in_([c.product_id for c in cart])).order_by(Product.id).with_for_update()
        )
    }
    subtotal, lines = Decimal("0.00"), []
    for c in cart:
        p = products[c.product_id]
        if c.quantity > p.stock:
            db.rollback()
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"“{p.name}” only has {p.stock} left. Update your cart and try again.",
            )
        subtotal += p.price * c.quantity
        lines.append(OrderItem(product_id=p.id, name=p.name, price=p.price, quantity=c.quantity))
        p.stock -= c.quantity
    shipping = shipping_for(subtotal)
    order = Order(
        user_id=user.id, subtotal=subtotal, shipping=shipping, total=subtotal + shipping, items=lines, **data.model_dump()
    )
    db.add(order)
    for c in cart:
        db.delete(c)
    db.commit()
    return order


@router.get("", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stmt = select(Order).where(Order.user_id == user.id).options(joinedload(Order.items)).order_by(Order.id.desc())
    return db.scalars(stmt).unique().all()


@router.get("/admin/all", response_model=list[AdminOrderOut], dependencies=[Depends(require_admin)])
def all_orders(status_filter: str = Query("", alias="status"), db: Session = Depends(get_db)):
    stmt = select(Order).options(joinedload(Order.items)).order_by(Order.id.desc())
    if status_filter:
        stmt = stmt.where(Order.status == status_filter)
    return db.scalars(stmt).unique().all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or (order.user_id != user.id and user.role != "admin"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found.")
    return order


@router.patch("/{order_id}/status", response_model=AdminOrderOut, dependencies=[Depends(require_admin)])
def update_status(order_id: int, data: StatusIn, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).where(Order.id == order_id).with_for_update())
    if not order:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found.")
    if order.status == data.status:
        return order
    if order.status == "cancelled":
        raise HTTPException(status.HTTP_409_CONFLICT, "A cancelled order cannot be reopened.")
    if data.status == "cancelled":  # put stock back
        for it in order.items:
            if it.product_id:
                p = db.get(Product, it.product_id, with_for_update=True)
                if p:
                    p.stock += it.quantity
    order.status = data.status
    db.commit()
    return order
