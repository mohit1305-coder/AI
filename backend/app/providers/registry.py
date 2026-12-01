"""
NOVA AI - Provider Registry & Health Diagnostic Engine
Maintains registered providers, verifies credentials, and computes capability matrices.
"""
from typing import Dict, List, Any, Optional
from app.providers.base import BaseLLMProvider, BaseImageProvider
from app.providers.openai_provider import OpenAIProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.anthropic_provider import AnthropicProvider
from app.providers.groq_provider import GroqProvider
from app.providers.ollama_provider import OllamaProvider
from app.providers.pollinations_provider import PollinationsImageProvider
from app.providers.search_provider import SearchProvider
from app.core.config import settings


class ProviderRegistry:
    def __init__(self):
        self._llm_providers: Dict[str, BaseLLMProvider] = {
            "openai": OpenAIProvider(),
            "gemini": GeminiProvider(),
            "anthropic": AnthropicProvider(),
            "groq": GroqProvider(),
            "ollama": OllamaProvider()
        }
        self._image_providers: Dict[str, BaseImageProvider] = {
            "pollinations": PollinationsImageProvider(),
            "openai": OpenAIProvider()
        }
        self._search_provider = SearchProvider()

    def get_llm_provider(self, name: Optional[str] = None) -> BaseLLMProvider:
        provider_name = (name or settings.DEFAULT_AI_PROVIDER).lower()
        if provider_name in self._llm_providers:
            return self._llm_providers[provider_name]
        return self._llm_providers["openai"]

    def get_image_provider(self, name: Optional[str] = None) -> BaseImageProvider:
        provider_name = (name or settings.IMAGE_PROVIDER).lower()
        if provider_name in self._image_providers:
            return self._image_providers[provider_name]
        return self._image_providers["pollinations"]

    def get_search_provider(self) -> SearchProvider:
        return self._search_provider

    async def get_all_provider_statuses(self) -> List[Dict[str, Any]]:
        """Run health checks across all registered providers."""
        statuses = []
        for name, provider in self._llm_providers.items():
            is_conf = provider.is_configured()
            is_healthy = False
            error_msg = None
            if is_conf:
                is_healthy, error_msg = await provider.health_check()
            else:
                error_msg = f"Credentials missing for {name}. Please configure in Settings."

            models = provider.list_models()
            statuses.append({
                "id": name,
                "name": name.capitalize(),
                "is_configured": is_conf,
                "is_available": is_healthy,
                "error_message": error_msg,
                "models": models
            })
        return statuses

    def list_all_models(self) -> List[Dict[str, Any]]:
        """List all supported models across all providers with live availability status."""
        all_models = []
        for name, provider in self._llm_providers.items():
            for m in provider.list_models():
                all_models.append(m)
        return all_models


registry = ProviderRegistry()
