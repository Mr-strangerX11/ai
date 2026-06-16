from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from db.database import get_db
from db.models import Transaction

router = APIRouter(prefix="/accounting", tags=["accounting"])


class TransactionIn(BaseModel):
    type: str          # income | expense
    amount: float
    category: str
    description: str
    date: str          # YYYY-MM-DD


def _serialize(t: Transaction) -> dict:
    return {
        "id": t.id,
        "type": t.type,
        "amount": t.amount,
        "category": t.category,
        "description": t.description,
        "date": t.date,
    }


@router.get("/transactions")
def list_transactions(db: Session = Depends(get_db)):
    rows = db.query(Transaction).order_by(Transaction.date.desc()).all()
    return [_serialize(r) for r in rows]


@router.post("/transactions", status_code=201)
def add_transaction(data: TransactionIn, db: Session = Depends(get_db)):
    t = Transaction(**data.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return _serialize(t)


@router.get("/profit-loss")
def profit_loss(db: Session = Depends(get_db)):
    income = db.query(func.sum(Transaction.amount)).filter(Transaction.type == "income").scalar() or 0
    expense = db.query(func.sum(Transaction.amount)).filter(Transaction.type == "expense").scalar() or 0
    return {
        "total_income": income,
        "total_expense": expense,
        "net_profit": income - expense,
    }


@router.get("/summary/monthly")
def monthly_summary(db: Session = Depends(get_db)):
    """Group transactions by month (YYYY-MM)."""
    rows = db.query(Transaction).all()
    monthly: dict[str, dict] = {}
    for r in rows:
        month = r.date[:7]  # YYYY-MM
        bucket = monthly.setdefault(month, {"income": 0, "expense": 0})
        bucket[r.type] += r.amount
    return [{"month": k, **v} for k, v in sorted(monthly.items())]
