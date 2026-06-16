"""
WhatsApp Business Cloud API integration.
Uses the official Meta Graph API — no third-party libraries needed.

Setup:
  1. Create a Meta Business app at developers.facebook.com
  2. Add WhatsApp product
  3. Get Phone Number ID and permanent access token
  4. Set WHATSAPP_TOKEN and WHATSAPP_PHONE_ID in .env
"""

import httpx
from config import get_settings

settings = get_settings()

GRAPH_API = "https://graph.facebook.com/v21.0"


async def send_text(to: str, message: str) -> dict:
    """Send a plain text WhatsApp message."""
    if not settings.whatsapp_token or not settings.whatsapp_phone_id:
        return {"error": "WhatsApp not configured. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_ID to .env"}

    # Normalize phone number — add country code if missing
    phone = to.replace(" ", "").replace("-", "").replace("+", "")
    if phone.startswith("98") and len(phone) == 10:
        phone = "977" + phone  # Nepal

    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{GRAPH_API}/{settings.whatsapp_phone_id}/messages",
            headers={"Authorization": f"Bearer {settings.whatsapp_token}"},
            json={
                "messaging_product": "whatsapp",
                "recipient_type": "individual",
                "to": phone,
                "type": "text",
                "text": {"preview_url": False, "body": message},
            },
        )

    data = res.json()
    if res.status_code == 200:
        return {"status": "sent", "message_id": data.get("messages", [{}])[0].get("id")}
    return {"error": data.get("error", {}).get("message", "Unknown WhatsApp error")}


async def send_invoice_notification(
    to: str,
    client_name: str,
    invoice_number: str,
    total: float,
) -> dict:
    message = (
        f"🧾 *Invoice from Chinki IT Solutions*\n\n"
        f"Dear {client_name},\n\n"
        f"Your invoice *{invoice_number}* is ready.\n"
        f"Amount: *Rs {total:,.2f}*\n\n"
        f"Payment via eSewa / Khalti / Bank Transfer.\n\n"
        f"Thank you! 🙏"
    )
    return await send_text(to, message)


async def send_payment_reminder(
    to: str,
    client_name: str,
    invoice_number: str,
    total: float,
    days_overdue: int,
) -> dict:
    message = (
        f"⏰ *Payment Reminder*\n\n"
        f"Dear {client_name},\n\n"
        f"Your invoice *{invoice_number}* for *Rs {total:,.2f}* "
        f"is overdue by {days_overdue} day{'s' if days_overdue > 1 else ''}.\n\n"
        f"Please process payment at your earliest convenience.\n\n"
        f"— Chinki IT Solutions"
    )
    return await send_text(to, message)


async def send_followup(to: str, client_name: str, project: str, message: str) -> dict:
    body = (
        f"Hi {client_name}! 👋\n\n"
        f"Following up on *{project}*:\n\n"
        f"{message}\n\n"
        f"— Chinki IT Solutions"
    )
    return await send_text(to, body)
