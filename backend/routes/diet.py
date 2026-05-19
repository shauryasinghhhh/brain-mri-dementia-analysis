"""
Stateless diet planning endpoint.
Generates and returns a weekly plan — no database save.
The frontend persists the plan in localStorage.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from routes.auth import get_current_user
from models.diet_engine import generate_weekly_plan

router = APIRouter(prefix="/diet", tags=["Diet Planning"])


class DietRequest(BaseModel):
    age:             int
    weight:          float
    diet_preference: str
    allergies:       list[str] = []
    severity:        str = "Moderate"


@router.post("/generate")
def generate_diet(req: DietRequest, current_user: dict = Depends(get_current_user)):
    if not (1 <= req.age <= 120):
        raise HTTPException(status_code=400, detail="Invalid age")
    if not (10 <= req.weight <= 500):
        raise HTTPException(status_code=400, detail="Invalid weight")

    plan = generate_weekly_plan(
        diet_preference=req.diet_preference,
        allergies=req.allergies,
        severity=req.severity,
        age=req.age,
        weight=req.weight,
    )
    return {"plan": plan}
