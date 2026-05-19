"""
Stateless auth — user data is encoded directly into the JWT.
No database required. Demo user matches the frontend hardcoded credentials.
"""
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr
from database.db import settings

router  = APIRouter(prefix="/auth", tags=["Authentication"])
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2  = OAuth2PasswordBearer(tokenUrl="/auth/login")

# In-memory user store — lazily seeded on first use.
_USERS: dict[str, dict] = {}

def _seed_demo_user():
    if "patient@demo.com" not in _USERS:
        _USERS["patient@demo.com"] = {
            "id":            "1",
            "name":          "John Doe",
            "email":         "patient@demo.com",
            "password_hash": pwd_ctx.hash("demo123"),
            "age":           68,
            "weight":        72.0,
            "gender":        "Male",
            "role":          "patient",
        }


# ── Schemas ───────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    name:     str
    email:    EmailStr
    password: str
    age:      int
    weight:   float
    gender:   str = "Other"

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user:         dict


# ── Helpers ───────────────────────────────────────────────────
def _create_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def _safe(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "password_hash"}

async def get_current_user(token: str = Depends(oauth2)) -> dict:
    _seed_demo_user()
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = _USERS.get(email)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return _safe(user)


# ── Endpoints ─────────────────────────────────────────────────
@router.post("/register", response_model=TokenResponse)
def register(req: RegisterRequest):
    _seed_demo_user()
    if req.email in _USERS:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = {
        "id":           str(len(_USERS) + 1),
        "name":         req.name,
        "email":        req.email,
        "password_hash": pwd_ctx.hash(req.password),
        "age":          req.age,
        "weight":       req.weight,
        "gender":       req.gender,
        "role":         "patient",
    }
    _USERS[req.email] = user
    token = _create_token({"sub": req.email})
    return TokenResponse(access_token=token, user=_safe(user))


@router.post("/login", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends()):
    _seed_demo_user()
    user = _USERS.get(form.username)
    if not user or not pwd_ctx.verify(form.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = _create_token({"sub": user["email"]})
    return TokenResponse(access_token=token, user=_safe(user))


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    return current_user
