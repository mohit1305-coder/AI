"""
NOVA AI - Image Studio API Endpoints
Handles text-to-image, artistic style transformation, image history, and file serving.
"""
from typing import List
import os
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.entities import User
from app.schemas.schemas import (
    ImageGenerateRequest, ImageTransformRequest, ImageOut
)
from app.services.image_service import image_service
from app.api.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/images", tags=["Image Studio"])


@router.post("/generate", response_model=ImageOut)
async def generate_image(
    payload: ImageGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        return await image_service.generate_image(
            db=db,
            user=current_user,
            prompt=payload.prompt,
            negative_prompt=payload.negative_prompt,
            provider_name=payload.provider,
            model_name=payload.model,
            style_preset=payload.style_preset,
            aspect_ratio=payload.aspect_ratio or "1:1",
            seed=payload.seed
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image generation failed: {str(e)}"
        )


@router.post("/transform", response_model=ImageOut)
async def transform_image(
    payload: ImageTransformRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        return await image_service.transform_image(
            db=db,
            user=current_user,
            source_image_base64=payload.source_image_base64,
            style_preset=payload.style_preset,
            prompt=payload.prompt,
            strength=payload.strength
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image transformation failed: {str(e)}"
        )


@router.get("/history", response_model=List[ImageOut])
async def get_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await image_service.get_history(db, current_user)


@router.delete("/{image_id}")
async def delete_image(
    image_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    success = await image_service.delete_image(db, image_id, current_user)
    if not success:
        raise HTTPException(status_code=404, detail="Image record not found.")
    return {"message": "Image deleted."}


@router.get("/file/{filename}")
async def serve_generated_file(filename: str):
    file_path = os.path.join(settings.GENERATED_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image file not found.")
    return FileResponse(file_path)


@router.get("/uploads/{filename}")
async def serve_uploaded_file(filename: str):
    file_path = os.path.join(settings.UPLOADS_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Uploaded file not found.")
    return FileResponse(file_path)
