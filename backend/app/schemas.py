from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v):
        return v.strip()

    @field_validator("email")
    @classmethod
    def lower_email(cls, v):
        return v.lower()


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v):
        return v.lower()


class UserOut(ORM):
    id: int
    name: str
    email: EmailStr
    role: str


class TokenOut(BaseModel):
    access_token: str
    user: UserOut


# ---- products
class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=5000)
    price: float = Field(ge=0, le=10_000_000)
    stock: int = Field(ge=0, le=1_000_000)
    category: str = Field(default="General", min_length=1, max_length=60)
    image_url: str = Field(default="", max_length=500)


class ProductOut(ORM):
    id: int
    name: str
    description: str
    price: float
    stock: int
    category: str
    image_url: str


class ProductPage(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    pages: int


# ---- cart
class CartAdd(BaseModel):
    product_id: int
    quantity: int = Field(default=1, ge=1, le=99)


class CartUpdate(BaseModel):
    quantity: int = Field(ge=1, le=99)


class CartItemOut(BaseModel):
    id: int
    product: ProductOut
    quantity: int
    line_total: float


class CartOut(BaseModel):
    items: list[CartItemOut]
    item_count: int
    subtotal: float
    shipping: float
    total: float


# ---- orders
class CheckoutIn(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    customer_email: EmailStr
    phone: str = Field(pattern=r"^[0-9+\-\s]{7,20}$")
    address: str = Field(min_length=5, max_length=300)
    city: str = Field(min_length=2, max_length=80)
    postal_code: str = Field(pattern=r"^[A-Za-z0-9\- ]{3,12}$")


class OrderItemOut(ORM):
    id: int
    product_id: int | None
    name: str
    price: float
    quantity: int


class OrderOut(ORM):
    id: int
    status: str
    subtotal: float
    shipping: float
    total: float
    customer_name: str
    customer_email: str
    phone: str
    address: str
    city: str
    postal_code: str
    created_at: datetime
    items: list[OrderItemOut]


class AdminOrderOut(OrderOut):
    user_id: int


class StatusIn(BaseModel):
    status: Literal["pending", "processing", "shipped", "delivered", "cancelled"]
