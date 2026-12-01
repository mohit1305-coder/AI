"""
NOVA AI - Image Studio Service
Manages text-to-image generation, artistic style transformations, image editing,
metadata persistence, and local image serving.
"""
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import base64
import os
import uuid
import aiofiles
from app.models.entities import GeneratedImage, User
from app.providers.registry import registry
from app.core.config import settings


class ImageService:
    async def generate_image(
        self,
        db: AsyncSession,
        user: User,
        prompt: str,
        negative_prompt: Optional[str] = None,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None,
        style_preset: Optional[str] = None,
        aspect_ratio: str = "1:1",
        seed: Optional[int] = None
    ) -> GeneratedImage:
        provider = registry.get_image_provider(provider_name)
        
        image_url = await provider.generate_image(
            prompt=prompt,
            negative_prompt=negative_prompt,
            style_preset=style_preset,
            aspect_ratio=aspect_ratio,
            seed=seed
        )

        record = GeneratedImage(
            user_id=user.id,
            prompt=prompt,
            negative_prompt=negative_prompt,
            provider=provider.get_provider_name(),
            model=model_name or "dall-e-3",
            style_preset=style_preset,
            aspect_ratio=aspect_ratio,
            image_url=image_url,
            metadata_json={"seed": seed, "aspect_ratio": aspect_ratio}
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)
        return record

    async def transform_image(
        self,
        db: AsyncSession,
        user: User,
        source_image_base64: str,
        style_preset: str,
        prompt: Optional[str] = None,
        strength: float = 0.75,
        provider_name: Optional[str] = None
    ) -> GeneratedImage:
        # Save source image locally for side-by-side comparison
        source_filename = f"src_{uuid.uuid4().hex[:12]}.png"
        source_path = os.path.join(settings.UPLOADS_DIR, source_filename)
        
        clean_base64 = source_image_base64
        if "base64," in clean_base64:
            clean_base64 = clean_base64.split("base64,")[1]
            
        async with aiofiles.open(source_path, "wb") as f:
            await f.write(base64.b64decode(clean_base64))
            
        source_url = f"/api/v1/images/uploads/{source_filename}"

        provider = registry.get_image_provider(provider_name)
        stylized_url = await provider.transform_image(
            source_image_base64=source_image_base64,
            style_preset=style_preset,
            prompt=prompt,
            strength=strength
        )

        record = GeneratedImage(
            user_id=user.id,
            prompt=prompt or f"Transform to {style_preset} style",
            provider=provider.get_provider_name(),
            model="style-transformer",
            style_preset=style_preset,
            aspect_ratio="1:1",
            image_url=stylized_url,
            source_image_url=source_url,
            metadata_json={"strength": strength, "style_preset": style_preset}
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)
        return record

    async def get_history(self, db: AsyncSession, user: User, limit: int = 50) -> List[GeneratedImage]:
        stmt = (
            select(GeneratedImage)
            .where(GeneratedImage.user_id == user.id)
            .order_by(GeneratedImage.created_at.desc())
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())

    async def delete_image(self, db: AsyncSession, image_id: str, user: User) -> bool:
        stmt = select(GeneratedImage).where(GeneratedImage.id == image_id, GeneratedImage.user_id == user.id)
        res = await db.execute(stmt)
        record = res.scalar_one_or_none()
        if not record:
            return False
        await db.delete(record)
        await db.commit()
        return True


image_service = ImageService()
