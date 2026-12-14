from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session, joinedload

from ..config import settings
from ..database import get_db
from ..deps import get_current_user
from ..models import CartItem, Product, User
from ..schemas import CartAdd, CartOut, CartUpdate

router = APIRouter(prefix="/api/cart", tags=["cart"])
D = Decimal


def shipping_for(subtotal: Decimal) -> Decimal:
    if subtotal == 0 or subtotal >= D(str(settings.FREE_SHIPPING_THRESHOLD)):
        return D("0.00")
    return D(str(settings.SHIPPING_FEE))


def build_cart(db: Session, user: User) -> CartOut:
    rows = db.scalars(
        select(CartItem).where(CartItem.user_id == user.id).options(joinedload(CartItem.product)).order_by(CartItem.id)
    ).all()
    items, subtotal = [], D("0.00")
    for r in rows:
        line = r.product.price * r.quantity
        subtotal += line
        items.append({"id": r.id, "product": r.product, "quantity": r.quantity, "line_total": line})
    shipping = shipping_for(subtotal)
    return CartOut(
        items=items,
        item_count=sum(r.quantity for r in rows),
        subtotal=subtotal,
        shipping=shipping,
        total=subtotal + shipping,
    )


def _own_item(db: Session, user: User, item_id: int) -> CartItem:
    item = db.scalar(select(CartItem).where(CartItem.id == item_id, CartItem.user_id == user.id))
    if not item:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Cart item not found.")
    return item


def _check_stock(product: Product, qty: int):
    if qty > product.stock:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Only {product.stock} of “{product.name}” left in stock." if product.stock else f"“{product.name}” is out of stock.",
        )


@router.get("", response_model=CartOut)
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return build_cart(db, user)


@router.post("/items", response_model=CartOut)
def add_item(data: CartAdd, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    product = db.get(Product, data.product_id)
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found.")
    item = db.scalar(select(CartItem).where(CartItem.user_id == user.id, CartItem.product_id == product.id))
    new_qty = (item.quantity if item else 0) + data.quantity
    _check_stock(product, new_qty)
    if item:
        item.quantity = new_qty
    else:
        db.add(CartItem(user_id=user.id, product_id=product.id, quantity=new_qty))
    db.commit()
    return build_cart(db, user)


@router.patch("/items/{item_id}", response_model=CartOut)
def update_item(item_id: int, data: CartUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = _own_item(db, user, item_id)
    _check_stock(item.product, data.quantity)
    item.quantity = data.quantity
    db.commit()
    return build_cart(db, user)


@router.delete("/items/{item_id}", response_model=CartOut)
def remove_item(item_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(_own_item(db, user, item_id))
    db.commit()
    return build_cart(db, user)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.execute(delete(CartItem).where(CartItem.user_id == user.id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
