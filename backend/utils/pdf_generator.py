"""
PDF Report Generator using ReportLab.
Generates a comprehensive clinical report for each MRI analysis.
"""
import io
import base64
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, Image as RLImage
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT

W, H = A4
BRAND_BLUE  = colors.HexColor("#1e40af")
BRAND_LIGHT = colors.HexColor("#dbeafe")
SEV_COLORS  = {
    "Mild":     colors.HexColor("#166534"),
    "Moderate": colors.HexColor("#92400e"),
    "Severe":   colors.HexColor("#991b1b"),
    "N/A":      colors.grey,
}


def _base64_to_image(b64: str, w_cm: float = 7, h_cm: float = 7) -> RLImage | None:
    try:
        data = base64.b64decode(b64)
        return RLImage(io.BytesIO(data), width=w_cm * cm, height=h_cm * cm)
    except Exception:
        return None


def generate_report(
    patient: dict,
    scan_result: dict,
    recommendations: list[str],
    diet_plan: list[dict] | None = None,
    progression: dict | None = None,
) -> bytes:
    """Returns PDF as bytes."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story  = []

    # ── Header ────────────────────────────────────────────────
    story.append(Paragraph(
        '<font color="#1e40af"><b>🧠 VascuDetect AI — Clinical Report</b></font>',
        ParagraphStyle("title", fontSize=20, leading=24, alignment=TA_CENTER)
    ))
    story.append(Paragraph(
        "Vascular Dementia Prediction System · Spherenex Innovation Labs",
        ParagraphStyle("sub", fontSize=9, textColor=colors.grey, alignment=TA_CENTER)
    ))
    story.append(Spacer(1, 0.3*cm))
    story.append(HRFlowable(width="100%", thickness=2, color=BRAND_BLUE))
    story.append(Spacer(1, 0.4*cm))

    # ── Patient Info ───────────────────────────────────────────
    story.append(Paragraph("<b>Patient Information</b>", styles["Heading2"]))
    pat_data = [
        ["Name",   patient.get("name", "N/A"), "Email",  patient.get("email", "N/A")],
        ["Age",    f"{patient.get('age', 'N/A')} years", "Gender", patient.get("gender", "N/A")],
        ["Report Date", datetime.now().strftime("%d %b %Y %H:%M"), "Report ID", f"VD-{datetime.now().strftime('%Y%m%d%H%M')}"],
    ]
    pat_table = Table(pat_data, colWidths=[3*cm, 6.5*cm, 3*cm, 6.5*cm])
    pat_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), BRAND_LIGHT),
        ("TEXTCOLOR",  (0, 0), (0, -1), BRAND_BLUE),
        ("TEXTCOLOR",  (2, 0), (2, -1), BRAND_BLUE),
        ("FONTNAME",   (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME",   (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE",   (0, 0), (-1, -1), 9),
        ("GRID",       (0, 0), (-1, -1), 0.5, colors.white),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [BRAND_LIGHT, colors.HexColor("#eff6ff")]),
        ("VALIGN",     (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(pat_table)
    story.append(Spacer(1, 0.5*cm))

    # ── AI Diagnosis ───────────────────────────────────────────
    story.append(Paragraph("<b>AI Diagnosis</b>", styles["Heading2"]))
    sev = scan_result.get("severity", "N/A")
    sev_color = SEV_COLORS.get(sev, colors.grey)
    diag_data = [
        ["Prediction",     scan_result.get("prediction", "N/A")],
        ["Severity",       sev],
        ["Confidence Score", f"{scan_result.get('confidence', 0)}%"],
        ["Detected",       "Yes" if scan_result.get("detected") else "No"],
    ]
    diag_table = Table(diag_data, colWidths=[5*cm, 14*cm])
    diag_table.setStyle(TableStyle([
        ("FONTNAME",  (0, 0), (0, -1), "Helvetica-Bold"),
        ("TEXTCOLOR", (0, 0), (0, -1), BRAND_BLUE),
        ("FONTSIZE",  (0, 0), (-1, -1), 10),
        ("GRID",      (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("TEXTCOLOR", (1, 1), (1, 1), sev_color),
        ("FONTNAME",  (1, 1), (1, 1), "Helvetica-Bold"),
    ]))
    story.append(diag_table)
    story.append(Spacer(1, 0.5*cm))

    # ── Affected Regions ───────────────────────────────────────
    regions = scan_result.get("affectedRegions", [])
    if regions:
        story.append(Paragraph("<b>Affected Brain Regions (Grad-CAM)</b>", styles["Heading2"]))
        reg_data = [["Region", "Activation %"]] + [[r["name"], f"{r['activation']}%"] for r in regions]
        reg_table = Table(reg_data, colWidths=[10*cm, 9*cm])
        reg_table.setStyle(TableStyle([
            ("BACKGROUND",  (0, 0), (-1, 0), BRAND_BLUE),
            ("TEXTCOLOR",   (0, 0), (-1, 0), colors.white),
            ("FONTNAME",    (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE",    (0, 0), (-1, -1), 10),
            ("GRID",        (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("ALIGN",       (1, 0), (1, -1), "CENTER"),
            ("TOPPADDING",  (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(reg_table)
        story.append(Spacer(1, 0.5*cm))

    # ── Recommendations ────────────────────────────────────────
    if recommendations:
        story.append(Paragraph("<b>Clinical Recommendations</b>", styles["Heading2"]))
        for i, rec in enumerate(recommendations, 1):
            story.append(Paragraph(f"{i}. {rec}", ParagraphStyle("rec", fontSize=10, leading=16, leftIndent=10)))
        story.append(Spacer(1, 0.5*cm))

    # ── Progression ────────────────────────────────────────────
    if progression and progression.get("result") not in (None, "Insufficient Data"):
        story.append(Paragraph("<b>Progression Analysis (LSTM)</b>", styles["Heading2"]))
        story.append(Paragraph(f"<b>Result:</b> {progression['result']}", ParagraphStyle("prog", fontSize=11, leading=16)))
        story.append(Paragraph(progression.get("explanation", ""), ParagraphStyle("progdesc", fontSize=10, leading=16, textColor=colors.grey)))
        story.append(Spacer(1, 0.5*cm))

    # ── Diet Summary ───────────────────────────────────────────
    if diet_plan:
        story.append(Paragraph("<b>Weekly Diet Plan (Day 1 — Monday)</b>", styles["Heading2"]))
        monday = diet_plan[0]
        diet_data = [["Meal", "Food", "Calories"]]
        for meal_type in ["breakfast", "lunch", "dinner"]:
            m = monday.get(meal_type, {})
            diet_data.append([meal_type.capitalize(), m.get("name", "N/A"), f"{m.get('calories', 0)} kcal"])
        diet_table = Table(diet_data, colWidths=[3*cm, 13*cm, 3*cm])
        diet_table.setStyle(TableStyle([
            ("BACKGROUND",  (0, 0), (-1, 0), BRAND_BLUE),
            ("TEXTCOLOR",   (0, 0), (-1, 0), colors.white),
            ("FONTNAME",    (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE",    (0, 0), (-1, -1), 10),
            ("GRID",        (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("TOPPADDING",  (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(diet_table)
        story.append(Spacer(1, 0.5*cm))

    # ── Disclaimer ─────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#e2e8f0")))
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(
        "<b>Medical Disclaimer:</b> This report is generated by an AI system for research and educational purposes only. "
        "It is not a substitute for professional medical diagnosis. Always consult a qualified neurologist or healthcare "
        "provider for medical decisions. The AI prediction may contain errors and should not be the sole basis for any "
        "clinical decision.",
        ParagraphStyle("disclaimer", fontSize=8, textColor=colors.grey, leading=12),
    ))

    doc.build(story)
    return buf.getvalue()
