# Hearth & Desk — E-Commerce Web Application

## 1. Technology stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite + React Router, plain CSS | Fast dev server, small bundle, no UI-library lock-in |
| Backend | FastAPI (Python 3.10+) + SQLAlchemy 2 | Typed validation (Pydantic), auto docs at `/docs` |
| Database | PostgreSQL 14+ | Transactions and row locks for safe stock handling |
| Auth | bcrypt password hashes + JWT bearer tokens | Stateless; role is re-checked against the DB on every request |

## 2. Folder structure
```
ecommerce-app/
├── database/schema.sql          # SQL schema (optional; the API also creates tables)
├── backend/
│   ├── requirements.txt  .env.example
│   ├── app/
│   │   ├── main.py  config.py  database.py  models.py  schemas.py
│   │   ├── security.py  deps.py  seed.py
│   │   └── routers/ auth.py  products.py  cart.py  orders.py
│   └── tests/test_api.py        # end-to-end tests on real PostgreSQL
└── frontend/
    ├── package.json  vite.config.js  index.html  .env.example
    └── src/
        ├── main.jsx  App.jsx  api.js  context.jsx  styles.css
        ├── components/ Navbar  Guards  ProductCard  ProductImage  Availability
        └── pages/ Shop  ProductDetail  CartPage  Checkout  Orders  AuthPages  Admin
```

## 3. Database setup
```bash
psql -U postgres -c "CREATE USER shop WITH PASSWORD 'shop_pw';"
psql -U postgres -c "CREATE DATABASE shopdb OWNER shop;"
# Optional - the API creates the same tables on first start:
psql -U shop -d shopdb -h localhost -f database/schema.sql
```
Tables: `users`, `products`, `cart_items`, `orders`, `order_items`. Order lines snapshot the product name and price, so order history survives product edits or deletion.

## 4. Environment variables
```bash
cd backend && cp .env.example .env      # then edit
cd ../frontend && cp .env.example .env  # optional in development
```
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `postgresql+psycopg2://USER:PASSWORD@HOST:5432/DBNAME` |
| `JWT_SECRET` | Long random string: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `JWT_EXPIRE_MINUTES` | Token lifetime (default 480) |
| `CORS_ORIGINS` | Comma-separated frontend origins |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin, created by the seed script. **Change the password.** |
| `SHIPPING_FEE`, `FREE_SHIPPING_THRESHOLD` | Shipping rule (default 49, free from 999) |
| `VITE_API_URL` | Frontend: API origin for production builds (empty in dev; Vite proxies `/api`) |
| `VITE_CURRENCY` | Frontend: ISO currency code (default `INR`) |

## 5. Install and run
```bash
# Terminal 1 - backend
cd backend
python3 -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m app.seed                                    # creates the admin + 8 starter products
uvicorn app.main:app --reload --port 8000             # API docs: http://localhost:8000/docs

# Terminal 2 - frontend
cd frontend
npm install
npm run dev                                           # http://localhost:5173
```
Log in with the admin email/password from your `.env` to manage products and orders. Anyone who signs up becomes a regular `user`; admins can only be created through the seed script or directly in the database.

## 6. REST API
| Method & path | Access | Purpose |
|---|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | public / user | Accounts |
| `GET /api/products?q=&category=&in_stock=&page=&page_size=` | public | Browse and search |
| `GET /api/products/categories`, `GET /api/products/{id}` | public | |
| `POST/PUT/DELETE /api/products[/{id}]` | **admin** | Manage catalog |
| `GET /api/cart`, `POST /api/cart/items`, `PATCH/DELETE /api/cart/items/{id}`, `DELETE /api/cart` | user | Cart (stored in the database) |
| `POST /api/orders` | user | Checkout (one transaction, locks stock rows) |
| `GET /api/orders`, `GET /api/orders/{id}` | owner / admin | Order tracking |
| `GET /api/orders/admin/all?status=`, `PATCH /api/orders/{id}/status` | **admin** | Manage orders |

Errors are always `{"detail": "readable message"}` with proper status codes (401, 403, 404, 409, 422).

## 7. Tests
```bash
cd backend
# once: CREATE DATABASE shop_test OWNER shop;
TEST_DATABASE_URL=postgresql+psycopg2://shop:shop_pw@localhost:5432/shop_test python -m pytest -q
```
Covers registration/login, role enforcement, product CRUD, search/filter/pagination, cart quantity changes and stock limits, cart isolation between users, checkout (stock decrement, cart cleared), order visibility, admin status changes, cancel-restores-stock, and order history surviving product deletion.

## 8. Notes and limits
- Payment is **cash on delivery**. No payment gateway or confirmation emails (out of scope).
- The JWT is kept in `localStorage` for simplicity. For production, use HTTPS and consider httpOnly cookies.
- Product images are admin-entered URLs; products without one show a tinted initials tile.


->> To contact the  admin =login with 
admin= admin@example.com
password=Admin@12345