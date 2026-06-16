import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Invoice
from core.pdf_generator import generate_invoice_pdf

router = APIRouter(prefix="/invoices", tags=["invoices"])


class InvoiceIn(BaseModel):
    client_name: str
    client_email: str | None = None
    client_phone: str | None = None
    amount: float
    tax_percent: float = 13.0
    description: str | None = None


def _serialize(inv: Invoice) -> dict:
    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "client_name": inv.client_name,
        "client_email": inv.client_email,
        "amount": inv.amount,
        "tax": inv.tax,
        "total": inv.total,
        "description": inv.description,
        "status": inv.status,
        "created_at": inv.created_at.isoformat(),
        "paid_at": inv.paid_at.isoformat() if inv.paid_at else None,
    }


@router.get("/")
def list_invoices(db: Session = Depends(get_db)):
    rows = db.query(Invoice).order_by(Invoice.created_at.desc()).all()
    return [_serialize(r) for r in rows]


@router.post("/", status_code=201)
def create_invoice(data: InvoiceIn, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    tax = round(data.amount * data.tax_percent / 100, 2)
    total = round(data.amount + tax, 2)
    inv_number = f"INV-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    inv = Invoice(
        invoice_number=inv_number,
        client_name=data.client_name,
        client_email=data.client_email,
        client_phone=data.client_phone,
        amount=data.amount,
        tax=tax,
        total=total,
        description=data.description,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    # Generate PDF in background
    def _gen_pdf():
        pdf_path = generate_invoice_pdf(
            invoice_number=inv_number,
            client_name=data.client_name,
            client_email=data.client_email,
            client_phone=data.client_phone,
            amount=data.amount,
            tax=tax,
            total=total,
            description=data.description,
        )
        inv.pdf_path = str(pdf_path)
        db.commit()

    background_tasks.add_task(_gen_pdf)
    return _serialize(inv)


@router.get("/{invoice_id}/pdf")
def download_pdf(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")

    # Generate PDF on demand if not already done
    if not inv.pdf_path:
        pdf_path = generate_invoice_pdf(
            invoice_number=inv.invoice_number,
            client_name=inv.client_name,
            client_email=inv.client_email,
            client_phone=inv.client_phone,
            amount=inv.amount,
            tax=inv.tax,
            total=inv.total,
            description=inv.description,
        )
        inv.pdf_path = str(pdf_path)
        db.commit()

    from pathlib import Path
    path = Path(inv.pdf_path)
    if not path.exists():
        raise HTTPException(404, "PDF not found — regenerating. Try again in a moment.")

    return FileResponse(
        path=str(path),
        media_type="application/pdf",
        filename=f"{inv.invoice_number}.pdf",
    )


@router.patch("/{invoice_id}/paid")
def mark_paid(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")
    inv.status = "paid"
    inv.paid_at = datetime.utcnow()
    db.commit()
    return _serialize(inv)
