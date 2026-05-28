"""
Seed the database with realistic demo data.

Idempotent: running it more than once will not create duplicates
(it checks for existing SKUs / emails first).

Run inside Docker:
    docker compose exec backend python -m app.seed

Run locally (with DATABASE_URL set):
    cd backend && python -m app.seed
"""
from decimal import Decimal

from sqlalchemy import select

from .database import SessionLocal, Base, engine
from . import models

# Make sure tables exist before seeding
Base.metadata.create_all(bind=engine)


PRODUCTS = [
    # name, sku, price, quantity
    ("Wireless Mouse", "WM-001", "899.00", 45),
    ("Mechanical Keyboard", "KB-002", "3499.00", 30),
    ("27\" 4K Monitor", "MON-027", "21999.00", 12),
    ("USB-C Hub (7-in-1)", "HUB-007", "1799.00", 60),
    ("Laptop Stand (Aluminium)", "STD-100", "1299.00", 8),     # low stock
    ("Noise-Cancelling Headphones", "HP-NC1", "8999.00", 18),
    ("Webcam 1080p", "CAM-108", "2499.00", 5),                 # low stock
    ("Ergonomic Office Chair", "CHR-200", "12499.00", 9),      # low stock
    ("Standing Desk (Electric)", "DSK-300", "27999.00", 6),    # low stock
    ("Desk Lamp (LED)", "LMP-050", "999.00", 75),
]

CUSTOMERS = [
    # full_name, email, phone
    ("Riya Sharma", "riya.sharma@example.com", "9876543210"),
    ("Arjun Mehta", "arjun.mehta@example.com", "9123456780"),
    ("Priya Nair", "priya.nair@example.com", "9988776655"),
    ("Karan Patel", "karan.patel@example.com", "9001122334"),
    ("Sneha Reddy", "sneha.reddy@example.com", "9445566778"),
]

# Each order: customer email -> list of (product sku, quantity)
ORDERS = [
    ("riya.sharma@example.com", [("WM-001", 2), ("KB-002", 1)]),
    ("arjun.mehta@example.com", [("MON-027", 1), ("HUB-007", 2)]),
    ("priya.nair@example.com", [("HP-NC1", 1)]),
    ("karan.patel@example.com", [("LMP-050", 3), ("WM-001", 1)]),
]


def seed():
    db = SessionLocal()
    try:
        # ---- Products ----
        sku_to_product = {}
        for name, sku, price, qty in PRODUCTS:
            existing = db.scalar(select(models.Product).where(models.Product.sku == sku))
            if existing:
                sku_to_product[sku] = existing
                continue
            p = models.Product(
                name=name, sku=sku, price=Decimal(price), quantity=qty
            )
            db.add(p)
            sku_to_product[sku] = p
        db.commit()
        for p in sku_to_product.values():
            db.refresh(p)
        print(f"Products ready: {len(sku_to_product)}")

        # ---- Customers ----
        email_to_customer = {}
        for full_name, email, phone in CUSTOMERS:
            existing = db.scalar(select(models.Customer).where(models.Customer.email == email))
            if existing:
                email_to_customer[email] = existing
                continue
            c = models.Customer(full_name=full_name, email=email, phone=phone)
            db.add(c)
            email_to_customer[email] = c
        db.commit()
        for c in email_to_customer.values():
            db.refresh(c)
        print(f"Customers ready: {len(email_to_customer)}")

        # ---- Orders (only if there are none yet) ----
        existing_orders = db.scalar(select(models.Order).limit(1))
        if existing_orders:
            print("Orders already exist - skipping order seeding.")
            return

        for email, lines in ORDERS:
            customer = email_to_customer[email]
            total = Decimal("0.00")
            order = models.Order(customer_id=customer.id, total_amount=Decimal("0.00"))
            db.add(order)
            db.flush()

            for sku, qty in lines:
                product = sku_to_product[sku]
                if product.quantity < qty:
                    # skip a line that would oversell rather than crash the seed
                    continue
                product.quantity -= qty
                total += Decimal(str(product.price)) * qty
                db.add(models.OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    quantity=qty,
                    unit_price=product.price,
                ))
            order.total_amount = total

        db.commit()
        print(f"Orders created: {len(ORDERS)}")
        print("Seed complete.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()