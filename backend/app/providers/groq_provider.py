"""
NOVA AI - Groq Provider Adapter
Supports ultra-fast inference with Llama 3.3 70B and Mixtral.
"""
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional
import httpx
import json
from app.providers.base import BaseLLMProvider
from app.core.config import settings


class GroqProvider(BaseLLMProvider):
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.default_model = settings.GROQ_MODEL
        self.base_url = "https://api.groq.com/openai/v1"

    def get_provider_name(self) -> str:
        return "groq"

    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip() and not self.api_key.startswith("your-"))

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        if not self.is_configured():
            return False, "Groq API key is missing. Set GROQ_API_KEY in .env or Settings."
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(
                    f"{self.base_url}/models",
                    headers={"Authorization": f"Bearer {self.api_key}"}
                )
                if res.status_code == 200:
                    return True, None
                return False, f"Groq returned status {res.status_code}: {res.text}"
        except Exception as e:
            return False, f"Groq connection error: {str(e)}"

    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        if not self.is_configured():
            raise ValueError("Groq API key is not configured. Add GROQ_API_KEY to your settings.")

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

        async with httpx.AsyncClient(timeout=45.0) as client:
            res = await client.post(
                f"{self.base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            )
            if res.status_code != 200:
                raise RuntimeError(f"Groq API error ({res.status_code}): {res.text}")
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
            yield "Groq API key is not configured. Please set GROQ_API_KEY in Settings."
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

        async with httpx.AsyncClient(timeout=60.0) as client:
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
                    err = await response.aread()
                    yield f"Groq stream error ({response.status_code}): {err.decode('utf-8')}"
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

    def list_models(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": "llama-3.3-70b-versatile",
                "name": "Llama 3.3 70B (Groq Ultra-Fast)",
                "provider": "groq",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": False,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 128000
            },
            {
                "id": "llama-3.1-8b-instant",
                "name": "Llama 3.1 8B Instant",
                "provider": "groq",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": False,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 128000
            }
        ]
