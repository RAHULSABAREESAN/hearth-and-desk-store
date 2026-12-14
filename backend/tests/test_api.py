"""End-to-end API tests against a real PostgreSQL database (TEST_DATABASE_URL)."""
import os

os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg2://shop:shop_pw@localhost:5432/shop_test"
)
os.environ.setdefault("JWT_SECRET", "test-secret")

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.security import hash_password


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add(User(name="Admin", email="admin@test.com", password_hash=hash_password("Admin@12345"), role="admin"))
        db.commit()
    with TestClient(app) as c:
        yield c


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def login(client, email, pw):
    r = client.post("/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


SHIP = {"customer_name": "Asha K", "customer_email": "asha@test.com", "phone": "9876543210",
        "address": "12 Lake Road", "city": "Coimbatore", "postal_code": "641001"}


def test_full_workflow(client):
    # registration + validation + duplicate
    assert client.post("/api/auth/register", json={"name": "A", "email": "bad", "password": "x"}).status_code == 422
    r = client.post("/api/auth/register", json={"name": "Asha K", "email": "Asha@Test.com", "password": "secret123"})
    assert r.status_code == 201 and r.json()["user"]["role"] == "user"
    assert client.post("/api/auth/register", json={"name": "Asha K", "email": "asha@test.com", "password": "secret123"}).status_code == 409
    assert client.post("/api/auth/login", json={"email": "asha@test.com", "password": "wrongpass"}).status_code == 401
    user = login(client, "asha@test.com", "secret123")
    admin = login(client, "admin@test.com", "Admin@12345")

    # role-based access
    p = {"name": "Lamp", "description": "Brass lamp", "price": 500, "stock": 5, "category": "Lighting", "image_url": ""}
    assert client.post("/api/products", json=p).status_code == 401
    assert client.post("/api/products", json=p, headers=auth(user)).status_code == 403
    assert client.get("/api/orders/admin/all", headers=auth(user)).status_code == 403
    assert client.post("/api/products", json={**p, "price": -1}, headers=auth(admin)).status_code == 422
    pid = client.post("/api/products", json=p, headers=auth(admin)).json()["id"]
    p2 = client.post("/api/products", json={**p, "name": "Mug", "description": "Ceramic mug", "price": 300, "stock": 1, "category": "Kitchen"}, headers=auth(admin)).json()["id"]

    # catalog: search, filter, pagination
    assert client.get("/api/products", params={"q": "lamp"}).json()["total"] == 1
    assert client.get("/api/products", params={"category": "Kitchen"}).json()["total"] == 1
    assert client.get("/api/products", params={"page_size": 1}).json()["pages"] == 2
    assert set(client.get("/api/products/categories").json()) == {"Lighting", "Kitchen"}

    # cart: requires login, add / increase / decrease / remove, stock limit
    assert client.get("/api/cart").status_code == 401
    c = client.post("/api/cart/items", json={"product_id": pid, "quantity": 2}, headers=auth(user)).json()
    assert c["subtotal"] == 1000 and c["shipping"] == 0 and c["total"] == 1000  # >= free-shipping threshold
    item = c["items"][0]["id"]
    c = client.patch(f"/api/cart/items/{item}", json={"quantity": 3}, headers=auth(user)).json()
    assert c["subtotal"] == 1500
    assert client.patch(f"/api/cart/items/{item}", json={"quantity": 6}, headers=auth(user)).status_code == 409
    c = client.patch(f"/api/cart/items/{item}", json={"quantity": 1}, headers=auth(user)).json()
    assert c["subtotal"] == 500 and c["shipping"] == 49 and c["total"] == 549
    c = client.post("/api/cart/items", json={"product_id": p2}, headers=auth(user)).json()
    assert c["item_count"] == 2 and c["subtotal"] == 800
    assert client.post("/api/cart/items", json={"product_id": p2}, headers=auth(user)).status_code == 409  # only 1 in stock
    # another user can't touch my cart items
    client.post("/api/auth/register", json={"name": "Bo Lee", "email": "bo@test.com", "password": "secret123"})
    other = login(client, "bo@test.com", "secret123")
    assert client.delete(f"/api/cart/items/{item}", headers=auth(other)).status_code == 404

    # checkout: validation, stock decrement, cart cleared
    assert client.post("/api/orders", json={**SHIP, "phone": "abc"}, headers=auth(user)).status_code == 422
    assert client.post("/api/orders", json=SHIP, headers=auth(other)).status_code == 400  # empty cart
    r = client.post("/api/orders", json=SHIP, headers=auth(user))
    assert r.status_code == 201, r.text
    order = r.json()
    assert order["total"] == 849 and order["status"] == "pending" and len(order["items"]) == 2
    assert client.get("/api/cart", headers=auth(user)).json()["items"] == []
    assert client.get(f"/api/products/{pid}").json()["stock"] == 4
    assert client.get(f"/api/products/{p2}").json()["stock"] == 0

    # order visibility
    assert len(client.get("/api/orders", headers=auth(user)).json()) == 1
    assert client.get("/api/orders", headers=auth(other)).json() == []
    assert client.get(f"/api/orders/{order['id']}", headers=auth(other)).status_code == 404
    assert client.get(f"/api/orders/{order['id']}", headers=auth(admin)).status_code == 200

    # admin manages orders; cancel restores stock; cancelled is final
    assert len(client.get("/api/orders/admin/all", headers=auth(admin)).json()) == 1
    assert client.patch(f"/api/orders/{order['id']}/status", json={"status": "nope"}, headers=auth(admin)).status_code == 422
    r = client.patch(f"/api/orders/{order['id']}/status", json={"status": "shipped"}, headers=auth(admin))
    assert r.json()["status"] == "shipped"
    assert client.patch(f"/api/orders/{order['id']}/status", json={"status": "cancelled"}, headers=auth(admin)).status_code == 200
    assert client.get(f"/api/products/{p2}").json()["stock"] == 1
    assert client.patch(f"/api/orders/{order['id']}/status", json={"status": "shipped"}, headers=auth(admin)).status_code == 409

    # admin edit + delete; order history survives deletion
    r = client.put(f"/api/products/{pid}", json={**p, "price": 650}, headers=auth(admin))
    assert r.json()["price"] == 650
    assert client.delete(f"/api/products/{pid}", headers=auth(admin)).status_code == 204
    assert client.get(f"/api/products/{pid}").status_code == 404
    assert client.get(f"/api/orders/{order['id']}", headers=auth(user)).json()["items"][0]["name"] == "Lamp"


def test_bad_token(client):
    assert client.get("/api/auth/me", headers=auth("garbage")).status_code == 401
