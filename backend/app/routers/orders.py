from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import get_db

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("", response_model=schemas.OrderOut, status_code=201)
def create_order(payload: schemas.OrderCreate, db: Session = Depends(get_db)):
    customer = db.get(models.Customer, payload.customer_id)
    if not customer:
        raise HTTPException(404, detail="Customer not found")

    # Aggregate duplicate product lines into a single requested quantity
    requested: dict[int, int] = {}
    for item in payload.items:
        requested[item.product_id] = requested.get(item.product_id, 0) + item.quantity

    # Lock product rows to prevent oversell under concurrent orders
    products = db.scalars(
        select(models.Product)
        .where(models.Product.id.in_(requested.keys()))
        .with_for_update()
    ).all()
    product_map = {p.id: p for p in products}

    total = Decimal("0.00")
    for product_id, qty in requested.items():
        product = product_map.get(product_id)
        if not product:
            raise HTTPException(400, detail=f"Product {product_id} not found")
        if product.quantity < qty:
            raise HTTPException(
                409,
                detail=f"Insufficient stock for '{product.sku}': "
                       f"available {product.quantity}, requested {qty}",
            )
        total += Decimal(str(product.price)) * qty

    order = models.Order(customer_id=payload.customer_id, total_amount=total)
    db.add(order)
    db.flush()

    for product_id, qty in requested.items():
        product = product_map[product_id]
        product.quantity -= qty
        db.add(models.OrderItem(
            order_id=order.id,
            product_id=product.id,
            quantity=qty,
            unit_price=product.price,
        ))

    db.commit()
    db.refresh(order)
    return order


@router.get("", response_model=list[schemas.OrderOut])
def list_orders(db: Session = Depends(get_db)):
    return db.scalars(select(models.Order).order_by(models.Order.id.desc())).all()


@router.get("/{order_id}", response_model=schemas.OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.get(models.Order, order_id)
    if not order:
        raise HTTPException(404, detail="Order not found")
    return order


@router.delete("/{order_id}", status_code=204)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.get(models.Order, order_id)
    if not order:
        raise HTTPException(404, detail="Order not found")

    # Restock on cancellation
    for item in order.items:
        product = db.get(models.Product, item.product_id)
        if product:
            product.quantity += item.quantity

    db.delete(order)
    db.commit()
