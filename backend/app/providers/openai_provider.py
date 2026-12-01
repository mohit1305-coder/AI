"""
NOVA AI - OpenAI Provider Adapter
Implements text generation, streaming, model verification, and DALL-E image generation.
"""
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional
import httpx
import json
from app.providers.base import BaseLLMProvider, BaseImageProvider
from app.core.config import settings


class OpenAIProvider(BaseLLMProvider, BaseImageProvider):
    def __init__(self):
        self.api_key = settings.OPENAI_API_KEY
        self.base_url = settings.OPENAI_BASE_URL.rstrip("/")
        self.default_model = settings.OPENAI_MODEL

    def get_provider_name(self) -> str:
        return "openai"

    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip() and not self.api_key.startswith("your-"))

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        if not self.is_configured():
            return False, "OpenAI API key is missing or not configured. Set OPENAI_API_KEY in .env or Settings."
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(
                    f"{self.base_url}/models",
                    headers={"Authorization": f"Bearer {self.api_key}"}
                )
                if res.status_code == 200:
                    return True, None
                return False, f"OpenAI returned status {res.status_code}: {res.text}"
        except Exception as e:
            return False, f"Connection to OpenAI failed: {str(e)}"

    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        if not self.is_configured():
            raise ValueError("OpenAI API key is not configured. Please add OPENAI_API_KEY to your environment or Settings.")

        target_model = model or self.default_model
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.post(
                f"{self.base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            )
            if res.status_code != 200:
                raise RuntimeError(f"OpenAI API error ({res.status_code}): {res.text}")
            data = res.json()
            return data["choices"][0]["message"]["content"]

    async def stream_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.is_configured():
            yield "OpenAI API key is not configured. Please set your OPENAI_API_KEY in Settings."
            return

        target_model = model or self.default_model
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "stream": True
        }

        async with httpx.AsyncClient(timeout=90.0) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            ) as response:
                if response.status_code != 200:
                    err_body = await response.aread()
                    yield f"Error from OpenAI ({response.status_code}): {err_body.decode('utf-8')}"
                    return

                async for line in response.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data: "):
                        raw_data = line[6:].strip()
                        if raw_data == "[DONE]":
                            break
                        try:
                            chunk = json.loads(raw_data)
                            delta = chunk["choices"][0]["delta"].get("content", "")
                            if delta:
                                yield delta
                        except Exception:
                            continue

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
        if not self.is_configured():
            raise ValueError("OpenAI API key is not configured for image generation.")

        full_prompt = prompt
        if style_preset:
            full_prompt = f"{prompt}, in {style_preset} style, high quality masterpiece"

        size = "1024x1024"
        if aspect_ratio == "16:9":
            size = "1792x1024"
        elif aspect_ratio == "9:16":
            size = "1024x1792"

        payload = {
            "model": "dall-e-3",
            "prompt": full_prompt,
            "n": 1,
            "size": size,
            "quality": "standard"
        }

        async with httpx.AsyncClient(timeout=90.0) as client:
            res = await client.post(
                f"{self.base_url}/images/generations",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            )
            if res.status_code != 200:
                raise RuntimeError(f"OpenAI Image API error ({res.status_code}): {res.text}")
            data = res.json()
            return data["data"][0]["url"]

    async def transform_image(
        self,
        source_image_base64: str,
        style_preset: str,
        prompt: Optional[str] = None,
        strength: float = 0.75
    ) -> str:
        # DALL-E 2 / 3 variations or edit with style prompt
        effective_prompt = f"Transform this image into {style_preset} style. {prompt or ''}".strip()
        return await self.generate_image(prompt=effective_prompt, style_preset=style_preset)

    def list_models(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": "gpt-4o",
                "name": "GPT-4o (Omni)",
                "provider": "openai",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 128000
            },
            {
                "id": "gpt-4o-mini",
                "name": "GPT-4o Mini",
                "provider": "openai",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 128000
            },
            {
                "id": "dall-e-3",
                "name": "DALL-E 3",
                "provider": "openai",
                "capabilities": {
                    "text_generation": False,
                    "streaming": False,
                    "vision": False,
                    "image_generation": True,
                    "tool_calling": False,
                    "local": False
                },
                "is_available": self.is_configured()
            }
        ]
