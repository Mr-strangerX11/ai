from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Customer

router = APIRouter(prefix="/crm", tags=["crm"])


class CustomerIn(BaseModel):
    name: str
    email: str
    phone: str | None = None
    company: str | None = None
    status: str = "lead"
    pipeline_stage: str = "prospect"
    total_value: float = 0.0
    notes: str | None = None


class CustomerPatch(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    status: str | None = None
    pipeline_stage: str | None = None
    total_value: float | None = None
    notes: str | None = None


def _serialize(c: Customer) -> dict:
    return {
        "id": c.id,
        "name": c.name,
        "email": c.email,
        "phone": c.phone,
        "company": c.company,
        "status": c.status,
        "pipeline_stage": c.pipeline_stage,
        "total_value": c.total_value,
        "notes": c.notes,
        "created_at": c.created_at.isoformat(),
    }


@router.get("/customers")
def list_customers(db: Session = Depends(get_db)):
    return [_serialize(c) for c in db.query(Customer).order_by(Customer.created_at.desc()).all()]


@router.post("/customers", status_code=201)
def add_customer(data: CustomerIn, db: Session = Depends(get_db)):
    c = Customer(**data.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return _serialize(c)


@router.patch("/customers/{customer_id}")
def update_customer(customer_id: int, data: CustomerPatch, db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(c, k, v)
    db.commit()
    return _serialize(c)


@router.delete("/customers/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if c:
        db.delete(c)
        db.commit()
    return {"status": "deleted"}


@router.get("/pipeline")
def pipeline_summary(db: Session = Depends(get_db)):
    customers = db.query(Customer).all()
    stages: dict[str, list] = {}
    for c in customers:
        stages.setdefault(c.pipeline_stage, []).append(_serialize(c))
    return stages
