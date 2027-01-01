"""
AIPath Backend Configuration
Environment-based settings with safe defaults for local development and production overrides.
"""
from functools import lru_cache
from typing import Any, List, Optional
from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Application
    APP_NAME: str = "AIPath"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "development"

    # Security
    SECRET_KEY: str = "CHANGE_THIS_IN_PRODUCTION_USE_A_LONG_RANDOM_STRING"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    BCRYPT_ROUNDS: int = 10

    # Database — defaults to SQLite for local dev; set to postgresql://... for Supabase PostgreSQL
    DATABASE_URL: str = "sqlite:///./aipath.db"

    # Gemini AI (set via environment — never hardcode)
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-1.5-flash"

    # File uploads & Supabase Storage
    MAX_UPLOAD_SIZE_MB: int = 10
    UPLOAD_DIR: str = "./uploads"
    SUPABASE_URL: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_STORAGE_BUCKET: str = "aipath-uploads"

    # Coding Lab Execution Policy
    # Disabled automatically in production unless explicitly set to true with an isolated sandbox.
    ENABLE_SERVER_CODE_EXECUTION: Optional[bool] = None

    # CORS (supports JSON list or comma-separated URLs in env vars)
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "https://aipath.onrender.com",
    ]

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 60

    @field_validator("ALLOWED_ORIGINS", mode="before")
    @classmethod
    def parse_allowed_origins(cls, value: Any) -> List[str]:
        if isinstance(value, str):
            raw = value.strip()
            if raw.startswith("["):
                import json
                parsed = json.loads(raw)
                return [str(item).strip().rstrip("/") for item in parsed if str(item).strip()]
            return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip().rstrip("/") for item in value if str(item).strip()]
        return ["http://localhost:5173"]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def is_code_execution_enabled(self) -> bool:
        if self.ENABLE_SERVER_CODE_EXECUTION is not None:
            return self.ENABLE_SERVER_CODE_EXECUTION
        return not self.is_production

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
