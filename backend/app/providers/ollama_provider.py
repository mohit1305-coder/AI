"""
NOVA AI - Ollama & Local AI Provider Adapter
Supports completely offline, privacy-first local LLMs (Llama 3, Mistral, Qwen, DeepSeek).
"""
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional
import httpx
import json
from app.providers.base import BaseLLMProvider
from app.core.config import settings


class OllamaProvider(BaseLLMProvider):
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.default_model = settings.OLLAMA_MODEL

    def get_provider_name(self) -> str:
        return "ollama"

    def is_configured(self) -> bool:
        # Local model is considered configured if base_url is present
        return bool(self.base_url)

    async def health_check(self) -> Tuple[bool, Optional[str]]:
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    data = res.json()
                    models = [m["name"] for m in data.get("models", [])]
                    return True, f"Connected to local Ollama. Found {len(models)} model(s): {', '.join(models[:3])}"
                return False, f"Ollama responded with status {res.status_code}"
        except Exception as e:
            return False, f"Local Ollama server is not running at {self.base_url}. Start Ollama or check URL."

    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        target_model = model or self.default_model
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens
            },
            "stream": False
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                res = await client.post(f"{self.base_url}/api/chat", json=payload)
                if res.status_code != 200:
                    raise RuntimeError(f"Ollama error ({res.status_code}): {res.text}")
                data = res.json()
                return data["message"]["content"]
            except httpx.ConnectError:
                raise ConnectionError(f"Cannot connect to local Ollama server at {self.base_url}. Please ensure Ollama is running.")

    async def stream_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        target_model = model or self.default_model
        formatted_messages = []
        if system_prompt:
            formatted_messages.append({"role": "system", "content": system_prompt})
        formatted_messages.extend(messages)

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "options": {
                "temperature": temperature,
                "num_predict": max_tokens
            },
            "stream": True
        }

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream(
                    "POST",
                    f"{self.base_url}/api/chat",
                    json=payload
                ) as response:
                    if response.status_code != 200:
                        err = await response.aread()
                        yield f"Ollama stream error: {err.decode('utf-8')}"
                        return

                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            data = json.loads(line)
                            chunk = data.get("message", {}).get("content", "")
                            if chunk:
                                yield chunk
                            if data.get("done", False):
                                break
                        except Exception:
                            continue
        except httpx.ConnectError:
            yield f"Error: Cannot connect to local Ollama at {self.base_url}. Please start Ollama."

    def list_models(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": "llama3.2",
                "name": "Llama 3.2 (Local Offline)",
                "provider": "ollama",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": False,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": True
                },
                "is_available": True,
                "context_window": 128000
            },
            {
                "id": "mistral",
                "name": "Mistral 7B (Local Offline)",
                "provider": "ollama",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": False,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": True
                },
                "is_available": True,
                "context_window": 32000
            },
            {
                "id": "qwen2.5-coder",
                "name": "Qwen 2.5 Coder (Local Offline)",
                "provider": "ollama",
                "capabilities": {
                    "text_generation": True,
                    "streaming": True,
                    "vision": False,
                    "image_generation": False,
                    "tool_calling": True,
                    "local": True
                },
                "is_available": True,
                "context_window": 32000
            }
        ]
