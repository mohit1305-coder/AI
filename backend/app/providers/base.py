"""
NOVA AI - Provider Abstraction Layer
Defines abstract base classes and interfaces for all AI providers.
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any, AsyncGenerator, Tuple, Optional


class BaseLLMProvider(ABC):
    """Abstract interface for large language model providers."""

    @abstractmethod
    def get_provider_name(self) -> str:
        """Return the unique provider identifier (e.g. 'openai', 'gemini')."""
        pass

    @abstractmethod
    def is_configured(self) -> bool:
        """Check whether the required credentials or endpoints are configured."""
        pass

    @abstractmethod
    async def health_check(self) -> Tuple[bool, Optional[str]]:
        """Verify live connectivity with the provider. Returns (is_healthy, error_detail)."""
        pass

    @abstractmethod
    async def generate_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> str:
        """Generate a complete text completion."""
        pass

    @abstractmethod
    async def stream_text(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = 2048,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        """Stream completion chunks as an asynchronous generator."""
        pass

    @abstractmethod
    def list_models(self) -> List[Dict[str, Any]]:
        """Return list of supported models with capability descriptors."""
        pass


class BaseImageProvider(ABC):
    """Abstract interface for image generation and transformation providers."""

    @abstractmethod
    def get_provider_name(self) -> str:
        pass

    @abstractmethod
    def is_configured(self) -> bool:
        pass

    @abstractmethod
    async def health_check(self) -> Tuple[bool, Optional[str]]:
        pass

    @abstractmethod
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
        """Generate an image from prompt and return the image URL or base64 URI."""
        pass

    @abstractmethod
    async def transform_image(
        self,
        source_image_base64: str,
        style_preset: str,
        prompt: Optional[str] = None,
        strength: float = 0.75
    ) -> str:
        """Transform an uploaded image into an artistic style."""
        pass


class BaseSearchProvider(ABC):
    """Abstract interface for web research search engines."""

    @abstractmethod
    async def search(self, query: str, max_results: int = 5) -> List[Dict[str, Any]]:
        """Search the web and return structured search results."""
        pass
