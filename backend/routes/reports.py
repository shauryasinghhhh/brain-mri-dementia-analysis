"""
Stateless PDF report endpoint.
Accepts scan data in the request body and returns a PDF — no database read.
The frontend passes the data it already has in localStorage.
"""
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from pydantic import BaseModel
from routes.auth import get_current_user
from utils.pdf_generator import generate_report
from models.lstm_model import predict_progression
from models.diet_engine import generate_weekly_plan

router = APIRouter(prefix="/reports", tags=["Reports"])


class ScanData(BaseModel):
    prediction:      str
    detected:        bool
    severity:        str
    confidence:      float
    affectedRegions: list[dict] = []
    recommendations: list[str]  = []
    progressionRisk: str        = "Moderate–High"
    scan_history:    list[dict] = []   # [{severity, confidence}, ...]
    diet_preference: str        = "Veg"
    allergies:       list[str]  = []


@router.post("/pdf")
def generate_pdf(data: ScanData, current_user: dict = Depends(get_current_user)):
    progression = predict_progression(data.scan_history) if data.scan_history else {
        "result": "Insufficient Data",
        "explanation": "Upload more scans for LSTM progression analysis.",
        "trend": [],
    }

    diet = generate_weekly_plan(
        diet_preference=data.diet_preference,
        allergies=data.allergies,
        severity=data.severity,
        age=current_user.get("age", 65),
        weight=current_user.get("weight", 70),
    )

    scan_result = {
        "prediction":      data.prediction,
        "detected":        data.detected,
        "severity":        data.severity,
        "confidence":      data.confidence,
        "affectedRegions": data.affectedRegions,
        "recommendations": data.recommendations,
        "progressionRisk": data.progressionRisk,
    }

    pdf_bytes = generate_report(
        patient=current_user,
        scan_result=scan_result,
        recommendations=data.recommendations,
        diet_plan=diet,
        progression=progression,
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="VascuDetect_Report.pdf"'},
    )
