"""Creates tables, the first admin (from .env) and a starter catalog. Safe to re-run."""
from sqlalchemy import select

from .config import settings
from .database import Base, SessionLocal, engine
from .models import Product, User
from .security import hash_password

STARTER = [
    ("Ceramic Pour-Over Set", "Hand-glazed dripper, carafe and two cups.", 2499, 25, "Kitchen"),
    ("Cast Iron Skillet 10in", "Pre-seasoned, oven safe to 260°C.", 1899, 40, "Kitchen"),
    ("Walnut Desk Shelf", "Solid walnut monitor riser with storage.", 3299, 12, "Desk"),
    ("Merino Desk Mat", "Felt mat, 80x40cm, non-slip base.", 1499, 60, "Desk"),
    ("Brass Task Lamp", "Dimmable LED lamp with weighted base.", 4199, 8, "Lighting"),
    ("Linen Throw Blanket", "Stonewashed linen, 130x170cm.", 2799, 0, "Home"),
    ("Canvas Tote Bag", "Heavy cotton canvas with inner pocket.", 699, 120, "Bags"),
    ("Steel Water Bottle 750ml", "Vacuum insulated, keeps cold for 24h.", 899, 90, "Bags"),
]


def run():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.email == settings.ADMIN_EMAIL.lower())):
            db.add(User(name=settings.ADMIN_NAME, email=settings.ADMIN_EMAIL.lower(),
                        password_hash=hash_password(settings.ADMIN_PASSWORD), role="admin"))
            print(f"Admin created: {settings.ADMIN_EMAIL}")
        if not db.scalar(select(Product).limit(1)):
            for n, d, p, s, c in STARTER:
                db.add(Product(name=n, description=d, price=p, stock=s, category=c, image_url=""))
            print(f"Seeded {len(STARTER)} products")
        db.commit()


if __name__ == "__main__":
    run()
