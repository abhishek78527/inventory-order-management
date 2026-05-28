from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import models, schemas
from .config import settings
from .database import Base, engine
from .deps import get_db
from .routers import products, customers, orders

LOW_STOCK_THRESHOLD = 10

# Create tables on startup (simple approach; for prod use Alembic migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Inventory & Order Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(customers.router)
app.include_router(orders.router)


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}


@app.get("/dashboard", response_model=schemas.DashboardStats, tags=["meta"])
def dashboard(db: Session = Depends(get_db)):
    total_products = db.scalar(select(func.count()).select_from(models.Product)) or 0
    total_customers = db.scalar(select(func.count()).select_from(models.Customer)) or 0
    total_orders = db.scalar(select(func.count()).select_from(models.Order)) or 0
    low_stock = db.scalars(
        select(models.Product)
        .where(models.Product.quantity < LOW_STOCK_THRESHOLD)
        .order_by(models.Product.quantity)
    ).all()
    return schemas.DashboardStats(
        total_products=total_products,
        total_customers=total_customers,
        total_orders=total_orders,
        low_stock_products=low_stock,
    )
