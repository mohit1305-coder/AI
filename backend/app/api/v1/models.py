"""
NOVA AI - Models & Provider Diagnostics API
Exposes configured models, capability matrices, and provider health checks.
"""
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from app.schemas.schemas import ModelInfo, ProviderStatus
from app.providers.registry import registry
from app.api.deps import get_current_user

router = APIRouter(prefix="", tags=["Models & Providers"])


@router.get("/models", response_model=List[ModelInfo])
async def list_models(current_user=Depends(get_current_user)):
    """Return all supported models with dynamic capability profiles."""
    return registry.list_all_models()


@router.get("/providers", response_model=List[ProviderStatus])
async def get_providers(current_user=Depends(get_current_user)):
    """Return configured status and live diagnostics for all AI providers."""
    return await registry.get_all_provider_statuses()


@router.get("/providers/health")
async def check_health(current_user=Depends(get_current_user)):
    """Perform on-demand health verification across all provider backends."""
    statuses = await registry.get_all_provider_statuses()
    healthy_count = sum(1 for s in statuses if s["is_available"])
    return {
        "healthy_count": healthy_count,
        "total_providers": len(statuses),
        "providers": statuses
    }
