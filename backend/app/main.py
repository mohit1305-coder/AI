"""
NOVA AI - Main FastAPI Application Factory
Assembles routers, middleware, database lifecycle, and OpenAPI specs.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.database.session import init_db

# Import all API v1 routers
from app.api.v1.auth import router as auth_router
from app.api.v1.chat import router as chat_router
from app.api.v1.models import router as models_router
from app.api.v1.images import router as images_router
from app.api.v1.coding import router as coding_router
from app.api.v1.research import router as research_router
from app.api.v1.documents import router as documents_router
from app.api.v1.voice import router as voice_router
from app.api.v1.automation import router as automation_router
from app.api.v1.tasks import router as tasks_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure directories and initialize DB schema
    settings.ensure_directories()
    await init_db()
    yield
    # Shutdown logic (clean up connections if any)


app = FastAPI(
    title=settings.APP_NAME,
    description="NOVA AI - Production-grade All-in-One Personal AI Assistant & Automation Platform",
    version="1.0.0",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    redoc_url=f"{settings.API_V1_PREFIX}/redoc",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Internal Server Error",
            "message": str(exc) if settings.APP_DEBUG else "An unexpected error occurred. Please consult server logs.",
            "path": request.url.path
        }
    )

# Root Health & Status
@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "env": settings.APP_ENV,
        "version": "1.0.0"
    }

# Mount API v1 Routers
api_v1 = FastAPI(title=f"{settings.APP_NAME} API v1")
api_v1.include_router(auth_router)
api_v1.include_router(chat_router)
api_v1.include_router(models_router)
api_v1.include_router(images_router)
api_v1.include_router(coding_router)
api_v1.include_router(research_router)
api_v1.include_router(documents_router)
api_v1.include_router(voice_router)
api_v1.include_router(automation_router)
api_v1.include_router(tasks_router)

app.mount(settings.API_V1_PREFIX, api_v1)
