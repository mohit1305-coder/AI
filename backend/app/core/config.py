"""
NOVA AI - Core Configuration Module
Handles environment variables, default settings, and system validation.
"""
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator
import os
import json


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Core Application
    APP_NAME: str = "NOVA AI"
    APP_ENV: str = "development"
    APP_DEBUG: bool = True
    APP_SECRET_KEY: str = "nova-ai-development-super-secret-key-change-in-production-32bytes"
    API_V1_PREFIX: str = "/api/v1"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./nova_ai.db"

    # Storage Paths
    BASE_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
    STORAGE_DIR: str = os.path.join(BASE_DIR, "storage")
    UPLOADS_DIR: str = os.path.join(BASE_DIR, "storage", "uploads")
    GENERATED_DIR: str = os.path.join(BASE_DIR, "storage", "generated")
    MAX_UPLOAD_SIZE_MB: int = 50

    # Default AI Settings
    DEFAULT_AI_PROVIDER: str = "openai"
    DEFAULT_AI_MODEL: str = "gpt-4o-mini"

    # OpenAI
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"

    # Google Gemini
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-1.5-flash"

    # Anthropic Claude
    ANTHROPIC_API_KEY: Optional[str] = None
    ANTHROPIC_MODEL: str = "claude-3-5-sonnet-20241022"

    # Groq
    GROQ_API_KEY: Optional[str] = None
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    # Ollama / Local AI
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2"
    ENABLE_LOCAL_AI_MODE: bool = False

    # Image Studio
    IMAGE_PROVIDER: str = "pollinations"  # Default zero-credential fallback
    IMAGE_API_KEY: Optional[str] = None
    IMAGE_MODEL: str = "dall-e-3"
    POLLINATIONS_ENABLED: bool = True

    # Web Research
    WEB_SEARCH_PROVIDER: str = "duckduckgo"
    TAVILY_API_KEY: Optional[str] = None
    SEARXNG_URL: Optional[str] = None

    # Voice
    VOICE_STT_PROVIDER: str = "webspeech"
    VOICE_TTS_PROVIDER: str = "webspeech"
    VOICE_API_KEY: Optional[str] = None

    # Automation
    ENABLE_DESKTOP_AUTOMATION: bool = True
    REQUIRE_APPROVAL_FOR_CONSEQUENTIAL: bool = True
    COMMAND_TIMEOUT_SECONDS: int = 30
    ALLOWED_COMMAND_PREFIXES: List[str] = [
        "npm", "pytest", "python", "git", "flake8", "node", "dir", "ls"
    ]

    # Email
    EMAIL_SMTP_HOST: Optional[str] = None
    EMAIL_SMTP_PORT: int = 587
    EMAIL_SMTP_USER: Optional[str] = None
    EMAIL_SMTP_PASSWORD: Optional[str] = None
    EMAIL_FROM_ADDRESS: Optional[str] = None
    WHATSAPP_ENABLED: bool = True

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception:
                return [i.strip() for i in v.split(",") if i.strip()]
        return v

    def ensure_directories(self):
        """Ensure all required runtime storage directories exist."""
        os.makedirs(self.STORAGE_DIR, exist_ok=True)
        os.makedirs(self.UPLOADS_DIR, exist_ok=True)
        os.makedirs(self.GENERATED_DIR, exist_ok=True)


settings = Settings()
settings.ensure_directories()
