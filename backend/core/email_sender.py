"""
Email sender using aiosmtplib (async SMTP).
Supports plain text and HTML emails with optional PDF attachments.
"""

import asyncio
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
from pathlib import Path

import aiosmtplib
from config import get_settings

settings = get_settings()


async def send_email(
    to: str,
    subject: str,
    body: str,
    html: bool = False,
    attachment_path: Path | None = None,
    from_name: str = "Chinki IT Solutions",
) -> dict:
    """Send an email. Returns {"status": "sent"} or {"error": "..."}."""
    if not settings.smtp_user or not settings.smtp_password:
        return {"error": "SMTP credentials not configured. Add SMTP_USER and SMTP_PASSWORD to .env"}

    msg = MIMEMultipart("mixed")
    msg["From"] = f"{from_name} <{settings.smtp_user}>"
    msg["To"] = to
    msg["Subject"] = subject

    body_part = MIMEText(body, "html" if html else "plain", "utf-8")
    msg.attach(body_part)

    if attachment_path and attachment_path.exists():
        with open(attachment_path, "rb") as f:
            part = MIMEBase("application", "octet-stream")
            part.set_payload(f.read())
        encoders.encode_base64(part)
        part.add_header("Content-Disposition", f'attachment; filename="{attachment_path.name}"')
        msg.attach(part)

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_user,
            password=settings.smtp_password,
            use_tls=False,
            start_tls=True,
        )
        return {"status": "sent", "to": to}
    except Exception as e:
        return {"error": str(e)}


async def send_invoice_email(
    to: str,
    client_name: str,
    invoice_number: str,
    total: float,
    pdf_path: Path | None = None,
) -> dict:
    subject = f"Invoice {invoice_number} from Chinki IT Solutions"
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #4f46e5; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 22px;">Chinki IT Solutions</h1>
        <p style="margin: 4px 0 0; opacity: 0.8; font-size: 14px;">Professional IT Services</p>
      </div>
      <div style="background: #f9fafb; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <p style="color: #374151; font-size: 15px;">Dear <strong>{client_name}</strong>,</p>
        <p style="color: #6b7280; font-size: 14px;">Please find attached your invoice for services rendered.</p>
        <div style="background: white; border: 2px solid #4f46e5; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
          <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Invoice Number</p>
          <p style="color: #111827; font-size: 18px; font-weight: bold; margin: 0 0 12px;">{invoice_number}</p>
          <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Amount Due</p>
          <p style="color: #4f46e5; font-size: 28px; font-weight: bold; margin: 0;">Rs {total:,.2f}</p>
        </div>
        <p style="color: #6b7280; font-size: 13px;">Payment Methods: eSewa · Khalti · Bank Transfer</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
          Thank you for your business! 🙏<br>
          Chinki IT Solutions · Kathmandu, Nepal
        </p>
      </div>
    </div>
    """
    return await send_email(to, subject, html_body, html=True, attachment_path=pdf_path)


async def send_followup_email(
    to: str,
    client_name: str,
    project_name: str,
    message: str,
) -> dict:
    subject = f"Following up — {project_name}"
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <p>Dear {client_name},</p>
      <p>{message}</p>
      <p>Best regards,<br><strong>Chinki AI</strong><br>Chinki IT Solutions</p>
    </div>
    """
    return await send_email(to, subject, html_body, html=True)
