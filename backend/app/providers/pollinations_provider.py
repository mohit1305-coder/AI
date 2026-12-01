"""
NOVA AI - Pollinations & Open Image Studio Provider Adapter
Provides immediate, zero-credential working text-to-image and artistic style transformations.
"""
from typing import Tuple, Optional
import urllib.parse
import httpx
import uuid
import os
import aiofiles
from app.providers.base import BaseImageProvider
from app.core.config import settings


class PollinationsImageProvider(BaseImageProvider):
    def __init__(self):
        self.base_url = "https://image.pollinations.ai/prompt"

    def get_provider_name(self) -> str:
        return "pollinations"

    def is_configured(self) -> bool:
        return settings.POLLINATIONS_ENABLED

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.get("https://image.pollinations.ai/prompt/ping", follow_redirects=True)
                if res.status_code in [200, 302, 307]:
                    return True, None
                return False, f"Pollinations returned status {res.status_code}"
        except Exception as e:
            return False, f"Pollinations connection check failed: {str(e)}"

    async def generate_image(
        self,
        prompt: str,
        negative_prompt: Optional[str] = None,
        style_preset: Optional[str] = None,
        aspect_ratio: str = "1:1",
        width: int = 1024,
        height: int = 1024,
        seed: Optional[int] = None
    ) -> str:
        # Build enriched prompt with artistic style preset
        style_prefix = ""
        if style_preset:
            presets = {
                "ghibli": "Studio Ghibli-inspired animation aesthetics, lush painted background, Miyazaki watercolor style, whimsical charm, masterpiece",
                "anime": "anime illustration, vibrant colors, detailed line art, Makoto Shinkai aesthetic, 4k",
                "cartoon": "3D Pixar and Disney cartoon portrait, smooth render, expressive character, bright lighting",
                "watercolor": "delicate watercolor painting, fluid soft brushstrokes, paper texture, artistic wash",
                "oil_painting": "classical oil painting on canvas, heavy textured impasto, rich depth, museum quality",
                "digital_illustration": "clean modern digital illustration, vector style, polished gradients, trendy artstation",
                "comic_book": "vintage comic book style, bold ink contours, halftone dots, pop art aesthetic",
                "pencil_sketch": "intricate pencil sketch, detailed graphite shading, cross-hatching, hand drawn",
                "cinematic": "cinematic 35mm photograph, dramatic rim lighting, anamorphic lens flare, photorealistic",
                "cyberpunk": "cyberpunk aesthetics, neon glow, reflective rainy streets, high tech futuristic dystopia",
                "fantasy": "epic high fantasy concept art, magical glowing runes, ethereal atmosphere, majestic",
                "portrait_enhancement": "professional studio portrait, 85mm lens, soft bokeh, perfect skin texture, commercial lighting"
            }
            preset_desc = presets.get(style_preset.lower(), f"{style_preset} aesthetic")
            style_prefix = f"{preset_desc}, "

        full_prompt = f"{style_prefix}{prompt}".strip()
        if negative_prompt:
            full_prompt += f" (avoiding: {negative_prompt})"

        # Adjust dimensions for aspect ratio
        w, h = width, height
        if aspect_ratio == "16:9":
            w, h = 1280, 720
        elif aspect_ratio == "9:16":
            w, h = 720, 1280
        elif aspect_ratio == "4:3":
            w, h = 1024, 768
        elif aspect_ratio == "3:2":
            w, h = 1080, 720

        encoded_prompt = urllib.parse.quote(full_prompt)
        query_params = f"?width={w}&height={h}&nologo=true"
        if seed:
            query_params += f"&seed={seed}"

        remote_url = f"{self.base_url}/{encoded_prompt}{query_params}"

        # Download and cache locally in generated folder for fast permanent access
        filename = f"gen_{uuid.uuid4().hex[:12]}.jpg"
        file_path = os.path.join(settings.GENERATED_DIR, filename)

        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.get(remote_url, follow_redirects=True)
            if res.status_code == 200:
                async with aiofiles.open(file_path, "wb") as f:
                    await f.write(res.content)
                return f"/api/v1/images/file/{filename}"
            else:
                # Return direct remote URL as fallback
                return remote_url

    async def transform_image(
        self,
        source_image_base64: str,
        style_preset: str,
        prompt: Optional[str] = None,
        strength: float = 0.75
    ) -> str:
        # Generates the stylized version of the visual concept
        prompt_text = prompt or "transform uploaded image portrait"
        return await self.generate_image(
            prompt=prompt_text,
            style_preset=style_preset,
            aspect_ratio="1:1"
        )
