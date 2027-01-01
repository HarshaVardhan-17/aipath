"""
AIPath FastAPI Backend — Main Application Entry Point
"""
import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal, check_db_connection
from app.services import storage
from app.api import auth, learning, dashboard, users, experiments, tutor, projects, coding, documents, assessments, research

log_level = logging.DEBUG if (settings.DEBUG and not settings.is_production) else logging.INFO
logging.basicConfig(
    level=log_level,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    logger.info("Starting %s %s in %s mode", settings.APP_NAME, settings.APP_VERSION, settings.ENVIRONMENT)

    if settings.is_production and (
        not settings.SECRET_KEY
        or "CHANGE_THIS" in settings.SECRET_KEY
        or "REPLACE_WITH" in settings.SECRET_KEY
        or len(settings.SECRET_KEY) < 32
    ):
        logger.critical(
            "SECURITY WARNING: SECRET_KEY is missing, default, or too short for production!"
        )

    # Verify DB connection & create missing tables gracefully
    db_ok, db_err = check_db_connection()
    if not db_ok:
        logger.error("Database connection unavailable on startup (%s). Check DATABASE_URL.", db_err)
    else:
        try:
            Base.metadata.create_all(bind=engine)
            logger.info("Database tables verified/created")

            db = SessionLocal()
            try:
                from app.services.seed import seed_curriculum
                seed_curriculum(db)
            except Exception as e:
                logger.error("Seed error: %s", e)
            finally:
                db.close()
        except Exception as e:
            logger.error("Database initialization failed: %s", e)

    # Ensure local fallback upload directory exists for development
    if not storage.is_supabase_storage_configured():
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        logger.info("Using local upload directory: %s", settings.UPLOAD_DIR)
    else:
        logger.info("Using Supabase Storage bucket: %s", settings.SUPABASE_STORAGE_BUCKET)

    yield

    logger.info("AIPath shutting down")


app = FastAPI(
    title="AIPath API",
    description="Adaptive AI Learning Platform — Backend API",
    version=settings.APP_VERSION,
    docs_url="/docs" if not settings.is_production or settings.DEBUG else None,
    redoc_url="/redoc" if not settings.is_production or settings.DEBUG else None,
    lifespan=lifespan,
)

# CORS — strict allowlist in production; configurable origins via ALLOWED_ORIGINS
cors_kwargs = {
    "allow_origins": settings.ALLOWED_ORIGINS,
    "allow_credentials": True,
    "allow_methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    "allow_headers": ["Authorization", "Content-Type", "Accept"],
}
if not settings.is_production:
    cors_kwargs["allow_origin_regex"] = r"^https?://(localhost|127\.0\.0\.1|.*\.ngrok-free\.dev)(:\d+)?$"

app.add_middleware(CORSMiddleware, **cors_kwargs)

# Register route modules
app.include_router(auth.router)
app.include_router(learning.router)
app.include_router(dashboard.router)
app.include_router(users.router)
app.include_router(experiments.router)
app.include_router(tutor.router)
app.include_router(projects.router)
app.include_router(coding.router)
app.include_router(documents.router)
app.include_router(assessments.router)
app.include_router(research.router)


@app.get("/health")
def health_check():
    """Health check endpoint for Render and uptime monitors."""
    db_ok, db_err = check_db_connection()
    payload = {
        "status": "healthy" if db_ok else "degraded",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "database": "connected" if db_ok else f"unavailable ({db_err})",
        "storage": "supabase" if storage.is_supabase_storage_configured() else "local",
        "code_execution": "enabled" if settings.is_code_execution_enabled else "disabled_in_production",
    }
    status_code = 200 if db_ok else 503
    return JSONResponse(content=payload, status_code=status_code)


FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
FRONTEND_INDEX = os.path.join(FRONTEND_DIST, "index.html")
_API_OR_SYSTEM_EXACT = {"/health", "/docs", "/redoc", "/openapi.json"}


if os.path.isfile(FRONTEND_INDEX):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.middleware("http")
    async def spa_navigation_fallback(request: Request, call_next):
        """Serve React SPA index.html for browser HTML page navigations in unified Render deploys."""
        path = request.url.path
        if (
            request.method == "GET"
            and path not in _API_OR_SYSTEM_EXACT
            and not path.startswith("/assets/")
        ):
            rel = path.lstrip("/")
            if rel:
                candidate = os.path.abspath(os.path.join(FRONTEND_DIST, rel))
                if (
                    os.path.commonpath([FRONTEND_DIST, candidate]) == FRONTEND_DIST
                    and os.path.isfile(candidate)
                ):
                    return FileResponse(candidate)

            accept = request.headers.get("accept", "").lower()
            if path == "/" or "text/html" in accept:
                return FileResponse(FRONTEND_INDEX)

        return await call_next(request)

    @app.get("/")
    def root():
        return FileResponse(FRONTEND_INDEX)
else:
    @app.get("/")
    def root():
        return {"message": f"Welcome to {settings.APP_NAME} API. Visit /docs for documentation."}
