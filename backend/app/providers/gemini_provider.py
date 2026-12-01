"""
NOVA AI - Google Gemini Provider Adapter
Supports Gemini 1.5 Pro, Flash, and 2.0 with text streaming and vision capabilities.
"""
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional
import httpx
import json
from app.providers.base import BaseLLMProvider
from app.core.config import settings


class GeminiProvider(BaseLLMProvider):
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.default_model = settings.GEMINI_MODEL

    def get_provider_name(self) -> str:
        return "gemini"

    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key.strip() and not self.api_key.startswith("your-"))

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        if not self.is_configured():
            return False, "Google Gemini API key is missing. Set GEMINI_API_KEY in .env or Settings."
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.get(
                    f"https://generativelanguage.googleapis.com/v1beta/models?key={self.api_key}"
                )
                if res.status_code == 200:
                    return True, None
                return False, f"Gemini API returned status {res.status_code}: {res.text}"
        except Exception as e:
            return False, f"Gemini connectivity check failed: {str(e)}"

    def _convert_messages(self, messages: List[Dict[str, str]], system_prompt: Optional[str] = None):
        contents = []
        for msg in messages:
            role = "user" if msg["role"] == "user" else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg["content"]}]
            })
        system_instruction = None
        if system_prompt:
            system_instruction = {"parts": [{"text": system_prompt}]}
        return contents, system_instruction

    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        if not self.is_configured():
            raise ValueError("Gemini API key is not configured. Add GEMINI_API_KEY to your settings.")

        target_model = model or self.default_model
        contents, system_instruction = self._convert_messages(messages, system_prompt)

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens
            }
        }
        if system_instruction:
            payload["systemInstruction"] = system_instruction

        async with httpx.AsyncClient(timeout=60.0) as client:
            res = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent?key={self.api_key}",
                headers={"Content-Type": "application/json"},
                json=payload
            )
            if res.status_code != 200:
                raise RuntimeError(f"Gemini API error ({res.status_code}): {res.text}")
            data = res.json()
            return data["candidates"][0]["content"]["parts"][0]["text"]

    async def stream_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.is_configured():
            yield "Gemini API key is not configured. Please set GEMINI_API_KEY in Settings."
            return

        target_model = model or self.default_model
        contents, system_instruction = self._convert_messages(messages, system_prompt)

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens
            }
        }
        if system_instruction:
            payload["systemInstruction"] = system_instruction

        async with httpx.AsyncClient(timeout=90.0) as client:
            async with client.stream(
                "POST",
                f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:streamGenerateContent?alt=sse&key={self.api_key}",
                headers={"Content-Type": "application/json"},
                json=payload
            ) as response:
                if response.status_code != 200:
                    err = await response.aread()
                    yield f"Gemini stream error ({response.status_code}): {err.decode('utf-8')}"
                    return

                async for line in response.aiter_lines():
                    if not line:
                        continue
                    if line.startswith("data: "):
                        raw_data = line[6:].strip()
                        try:
                            data = json.loads(raw_data)
                            candidates = data.get("candidates", [])
                            if candidates and "content" in candidates[0]:
                                parts = candidates[0]["content"].get("parts", [])
                                for p in parts:
                                    if "text" in p:
                                        yield p["text"]
                        except Exception:
                            continue

    def list_models(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": "gemini-1.5-flash",
                "name": "Gemini 1.5 Flash",
                "provider": "gemini",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 1000000
            },
            {
                "id": "gemini-1.5-pro",
                "name": "Gemini 1.5 Pro",
                "provider": "gemini",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 2000000
            },
            {
                "id": "gemini-2.0-flash",
                "name": "Gemini 2.0 Flash (Next-Gen)",
                "provider": "gemini",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": True,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": False
                },
                "is_available": self.is_configured(),
                "context_window": 1000000
            }
        ]
