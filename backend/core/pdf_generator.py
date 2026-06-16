"""
Professional invoice PDF generator using ReportLab.
Generates a clean A4 invoice with company branding, line items, and Nepal VAT.
"""

from pathlib import Path
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_RIGHT, TA_CENTER, TA_LEFT


# Brand color — indigo
BRAND = colors.HexColor("#4f46e5")
LIGHT = colors.HexColor("#f5f5f5")
DARK = colors.HexColor("#1a1a2e")
MUTED = colors.HexColor("#6b7280")


def generate_invoice_pdf(
    invoice_number: str,
    client_name: str,
    client_email: str | None,
    client_phone: str | None,
    amount: float,
    tax: float,
    total: float,
    description: str | None,
    company_name: str = "Chinki IT Solutions",
    company_email: str = "info@chinki.com.np",
    company_phone: str = "+977-9800000000",
    company_address: str = "Kathmandu, Nepal",
    company_pan: str = "XXX-XXX-XXX",
    output_dir: Path | None = None,
) -> Path:
    if output_dir is None:
        from config import get_settings
        output_dir = get_settings().data_dir / "invoices"
    output_dir.mkdir(parents=True, exist_ok=True)

    pdf_path = output_dir / f"{invoice_number}.pdf"
    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
    )

    styles = getSampleStyleSheet()
    story = []

    def style(name: str, **kw) -> ParagraphStyle:
        base = styles[name]
        return ParagraphStyle(name + "_custom", parent=base, **kw)

    H1 = style("Heading1", fontSize=24, textColor=BRAND, spaceAfter=2)
    H2 = style("Heading2", fontSize=11, textColor=DARK, spaceAfter=2)
    NORMAL = style("Normal", fontSize=9, textColor=DARK)
    SMALL = style("Normal", fontSize=8, textColor=MUTED)
    RIGHT = style("Normal", fontSize=9, alignment=TA_RIGHT)
    BIG_RIGHT = style("Normal", fontSize=20, fontName="Helvetica-Bold", textColor=BRAND, alignment=TA_RIGHT)
    CENTER = style("Normal", fontSize=9, alignment=TA_CENTER, textColor=MUTED)

    # ── Header ──────────────────────────────────────────────────────────
    header_data = [
        [
            Paragraph(company_name, H1),
            Paragraph("TAX INVOICE", BIG_RIGHT),
        ]
    ]
    header_table = Table(header_data, colWidths=["60%", "40%"])
    header_table.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM")]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=2, color=BRAND, spaceAfter=6))

    # Company info + Invoice meta
    invoice_date = datetime.now().strftime("%d %B %Y")
    meta_data = [
        [
            Paragraph(f"{company_address}<br/>{company_email}<br/>{company_phone}<br/>PAN: {company_pan}", SMALL),
            Paragraph(
                f"<b>Invoice #:</b> {invoice_number}<br/>"
                f"<b>Date:</b> {invoice_date}<br/>"
                f"<b>Due:</b> Upon receipt",
                style("Normal", fontSize=9, alignment=TA_RIGHT),
            ),
        ]
    ]
    meta_table = Table(meta_data, colWidths=["60%", "40%"])
    story.append(meta_table)
    story.append(Spacer(1, 8 * mm))

    # ── Bill To ─────────────────────────────────────────────────────────
    story.append(Paragraph("BILL TO", style("Normal", fontSize=8, textColor=BRAND, fontName="Helvetica-Bold")))
    story.append(Spacer(1, 2 * mm))
    bill_lines = [client_name]
    if client_email:
        bill_lines.append(client_email)
    if client_phone:
        bill_lines.append(client_phone)
    story.append(Paragraph("<br/>".join(bill_lines), H2))
    story.append(Spacer(1, 8 * mm))

    # ── Line Items ───────────────────────────────────────────────────────
    item_data = [
        ["#", "Description", "Amount"],
        ["1", description or "Professional Services", f"Rs {amount:,.2f}"],
    ]
    item_table = Table(item_data, colWidths=["8%", "72%", "20%"])
    item_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), BRAND),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("FONTSIZE", (0, 1), (-1, -1), 9),
        ("ALIGN", (2, 0), (2, -1), "RIGHT"),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e5e7eb")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(item_table)
    story.append(Spacer(1, 6 * mm))

    # ── Totals ───────────────────────────────────────────────────────────
    totals_data = [
        ["", "Subtotal:", f"Rs {amount:,.2f}"],
        ["", f"VAT (13%):", f"Rs {tax:,.2f}"],
        ["", "TOTAL:", f"Rs {total:,.2f}"],
    ]
    totals_table = Table(totals_data, colWidths=["50%", "30%", "20%"])
    totals_table.setStyle(TableStyle([
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (1, 0), (2, -1), "RIGHT"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LINEABOVE", (1, 2), (2, 2), 1.5, BRAND),
        ("FONTNAME", (1, 2), (2, 2), "Helvetica-Bold"),
        ("FONTSIZE", (1, 2), (2, 2), 11),
        ("TEXTCOLOR", (1, 2), (2, 2), BRAND),
    ]))
    story.append(totals_table)
    story.append(Spacer(1, 10 * mm))

    # ── Payment Instructions ─────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#e5e7eb"), spaceAfter=6))
    story.append(Paragraph("Payment Methods", style("Normal", fontSize=9, fontName="Helvetica-Bold", textColor=DARK)))
    story.append(Spacer(1, 2 * mm))
    payment_info = (
        "eSewa: 9800000000 · Khalti: 9800000000 · "
        "Bank: NIC Asia Bank · A/C: 12345678901234"
    )
    story.append(Paragraph(payment_info, SMALL))
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("Thank you for your business! 🙏", CENTER))

    doc.build(story)
    return pdf_path
