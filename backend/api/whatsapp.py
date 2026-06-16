from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from db.database import get_db
from db.models import Invoice
from core.whatsapp import (
    send_text, send_invoice_notification, send_payment_reminder, send_followup
)

router = APIRouter(prefix="/whatsapp", tags=["whatsapp"])


class TextRequest(BaseModel):
    to: str
    message: str


class InvoiceWaRequest(BaseModel):
    invoice_id: int
    phone: str


class FollowupRequest(BaseModel):
    to: str
    client_name: str
    project: str
    message: str


@router.post("/send")
async def wa_send(req: TextRequest):
    result = await send_text(req.to, req.message)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@router.post("/invoice")
async def wa_invoice(req: InvoiceWaRequest, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == req.invoice_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")
    result = await send_invoice_notification(req.phone, inv.client_name, inv.invoice_number, inv.total)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@router.post("/reminder")
async def wa_reminder(invoice_id: int, phone: str, days_overdue: int = 7, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "Invoice not found")
    result = await send_payment_reminder(phone, inv.client_name, inv.invoice_number, inv.total, days_overdue)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@router.post("/followup")
async def wa_followup(req: FollowupRequest):
    result = await send_followup(req.to, req.client_name, req.project, req.message)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result
