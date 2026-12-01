"""
NOVA AI - Anthropic Claude Provider Adapter
Supports Claude 3.5 Sonnet, Haiku, and Opus with streaming and reasoning capabilities.
"""
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional
import httpx
import json
from app.providers.base import BaseLLMProvider
from app.core.config import settings


class AnthropicProvider(BaseLLMProvider):
    def __init__(self):
        self.api_key = settings.ANTHROPIC_API_KEY
        self.default_model = settings.ANTHROPIC_MODEL

    def get_provider_name(self) -> str:
        return "anthropic"

    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip() and not self.api_key.startswith("your-"))

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        if not self.is_configured():
            return False, "Anthropic API key is missing. Set ANTHROPIC_API_KEY in .env or Settings."
        try:
            # Send a minimal 1-token message check
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": self.api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json"
                    },
                    json={
                        "model": "claude-3-5-haiku-20241022",
                        "max_tokens": 1,
                        "messages": [{"role": "user", "content": "hi"}]
                    }
                )
                if res.status_code == 200:
                    return True, None
                return False, f"Anthropic returned status {res.status_code}: {res.text}"
        except Exception as e:
            return False, f"Anthropic connection error: {str(e)}"

    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        if not self.is_configured():
            raise ValueError("Anthropic API key is not configured. Add ANTHROPIC_API_KEY to your settings.")

        target_model = model or self.default_model
        payload = {
            "model": target_model,
            "max_tokens": max_tokens or 2048,
            "temperature": temperature,
            "messages": messages
        }
        if system_prompt:
            payload["system"] = system_prompt

        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": self.api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json=payload
            )
            if res.status_code != 200:
                raise RuntimeError(f"Anthropic API error ({res.status_code}): {res.text}")
            data = res.json()
            return data["content"][0]["text"]

    async def stream_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.is_configured():
            yield "Anthropic API key is not configured. Please set ANTHROPIC_API_KEY in Settings."
            return

        target_model = model or self.default_model
        payload = {
            "model": target_model,
            "max_tokens": max_tokens or 2048,
            "temperature": temperature,
            "messages": messages,
            "stream": True
        }
        if system_prompt:
            payload["system"] = system_prompt

        async with httpx.AsyncClient(timeout=90.0) as client:
            async with client.stream(
                "POST",
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": self.api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json=payload
            ) as response:
                if response.status_code != 200:
                    err = await response.aread()
                    yield f"Anthropic stream error ({response.status_code}): {err.decode('utf-8')}"
                    return

                async for line in response.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data: "):
                        raw_data = line[6:].strip()
                        try:
                            event = json.loads(raw_data)
                            event_type = event.get("type")
                            if event_type == "content_block_delta":
                                delta = event.get("delta", {})
                                if delta.get("type") == "text_delta":
                                    yield delta.get("text", "")
                        except Exception:
                            continue

    def list_models(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": "claude-3-5-sonnet-20241022",
                "name": "Claude 3.5 Sonnet",
                "provider": "anthropic",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 200000
            },
            {
                "id": "claude-3-5-haiku-20241022",
                "name": "Claude 3.5 Haiku",
                "provider": "anthropic",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 200000
            }
        ]
