from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from db.database import get_db
from db.models import Invoice, Customer, Task, Transaction

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    total_revenue = db.query(func.sum(Transaction.amount)).filter(Transaction.type == "income").scalar() or 0
    total_customers = db.query(func.count(Customer.id)).scalar() or 0
    pending_tasks = db.query(func.count(Task.id)).filter(Task.status != "done").scalar() or 0
    unpaid_invoices = db.query(func.count(Invoice.id)).filter(Invoice.status == "unpaid").scalar() or 0

    # Monthly revenue for last 6 months
    rows = db.query(Transaction).filter(Transaction.type == "income").all()
    monthly: dict[str, float] = {}
    for r in rows:
        month = r.date[:7]
        monthly[month] = monthly.get(month, 0) + r.amount

    monthly_revenue = [{"month": k[-5:].replace("-", "/"), "amount": v} for k, v in sorted(monthly.items())[-6:]]

    return {
        "total_revenue": total_revenue,
        "total_customers": total_customers,
        "pending_tasks": pending_tasks,
        "unpaid_invoices": unpaid_invoices,
        "monthly_revenue": monthly_revenue,
        "recent_activity": [],
    }
