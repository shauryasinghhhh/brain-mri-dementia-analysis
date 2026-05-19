"""
No database — backend is stateless. All persistence is handled by
the frontend via localStorage. This module only exposes settings (JWT config).
"""
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    SECRET_KEY: str = "vascudetect-secret-key-change-in-production"
    ALGORITHM:  str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    class Config:
        env_file = ".env"


settings = Settings()
