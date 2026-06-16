from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Invoice
from core.email_sender import send_email, send_invoice_email, send_followup_email

router = APIRouter(prefix="/email", tags=["email"])


class EmailRequest(BaseModel):
    to: str
    subject: str
    body: str
    html: bool = False


class InvoiceEmailRequest(BaseModel):
    invoice_id: int


class FollowupRequest(BaseModel):
    to: str
    client_name: str
    project_name: str
    message: str


@router.post("/send")
async def send_custom_email(req: EmailRequest):
    result = await send_email(req.to, req.subject, req.body, req.html)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@router.post("/invoice/{invoice_id}")
async def email_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")
    if not inv.client_email:
        raise HTTPException(400, "Invoice has no client email")

    pdf_path = Path(inv.pdf_path) if inv.pdf_path else None
    result = await send_invoice_email(
        to=inv.client_email,
        client_name=inv.client_name,
        invoice_number=inv.invoice_number,
        total=inv.total,
        pdf_path=pdf_path,
    )
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@router.post("/followup")
async def send_followup(req: FollowupRequest):
    result = await send_followup_email(req.to, req.client_name, req.project_name, req.message)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result
