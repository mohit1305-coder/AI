"""
NOVA AI - Pydantic Request & Response Validation Schemas
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


# ==============================================================================
# Authentication & User Schemas
# ==============================================================================
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UserPreferencesUpdate(BaseModel):
    theme: Optional[str] = None
    default_provider: Optional[str] = None
    default_model: Optional[str] = None
    local_mode_enabled: Optional[bool] = None
    settings_json: Optional[Dict[str, Any]] = None


class UserPreferencesOut(BaseModel):
    theme: str
    default_provider: str
    default_model: str
    local_mode_enabled: bool
    settings_json: Dict[str, Any]

    class Config:
        from_attributes = True


# ==============================================================================
# Conversation & Chat Schemas
# ==============================================================================
class MessageCreate(BaseModel):
    role: str
    content: str
    model: Optional[str] = None
    attachments: Optional[List[Dict[str, Any]]] = None


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    thoughts: Optional[str] = None
    model: Optional[str] = None
    attachments_json: Optional[List[Any]] = []
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"
    provider: Optional[str] = "openai"
    model: Optional[str] = "gpt-4o-mini"
    system_prompt: Optional[str] = None


class ConversationOut(BaseModel):
    id: str
    title: str
    provider: str
    model: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ConversationDetail(ConversationOut):
    messages: List[MessageOut] = []


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str
    provider: Optional[str] = None
    model: Optional[str] = None
    system_prompt: Optional[str] = None
    stream: bool = False
    attachments: Optional[List[Dict[str, Any]]] = None


# ==============================================================================
# Model & Provider Schemas
# ==============================================================================
class ModelCapability(BaseModel):
    text_generation: bool = True
    streaming: bool = True
    vision: bool = False
    image_generation: bool = False
    tool_calling: bool = False
    local: bool = False


class ModelInfo(BaseModel):
    id: str
    name: str
    provider: str
    capabilities: ModelCapability
    is_available: bool = True
    context_window: Optional[int] = None


class ProviderStatus(BaseModel):
    id: str
    name: str
    is_configured: bool
    is_available: bool
    error_message: Optional[str] = None
    models: List[ModelInfo] = []


# ==============================================================================
# AI Image Studio Schemas
# ==============================================================================
class ImageGenerateRequest(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = None
    provider: Optional[str] = "pollinations"
    model: Optional[str] = "dall-e-3"
    style_preset: Optional[str] = None
    aspect_ratio: Optional[str] = "1:1"
    width: Optional[int] = 1024
    height: Optional[int] = 1024
    seed: Optional[int] = None


class ImageTransformRequest(BaseModel):
    source_image_base64: str
    style_preset: str
    prompt: Optional[str] = None
    strength: float = 0.75


class ImageOut(BaseModel):
    id: str
    prompt: str
    negative_prompt: Optional[str] = None
    provider: str
    model: str
    style_preset: Optional[str] = None
    aspect_ratio: str
    image_url: str
    source_image_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ==============================================================================
# Coding Agent Schemas
# ==============================================================================
class CodeExplainRequest(BaseModel):
    code: str
    language: Optional[str] = "python"
    query: Optional[str] = "Explain this code and identify any potential bugs or performance bottlenecks."


class RepoAnalyzeRequest(BaseModel):
    directory_path: str


class BugItem(BaseModel):
    type: str  # Confirmed, Likely, Potential, Verification Needed
    file_path: Optional[str] = None
    line_number: Optional[int] = None
    message: str
    suggested_fix: Optional[str] = None


class BugDetectResponse(BaseModel):
    issues: List[BugItem] = []
    summary: str


class PatchApplyRequest(BaseModel):
    file_path: str
    original_code: str
    modified_code: str


class CommandExecuteRequest(BaseModel):
    command: str
    cwd: Optional[str] = None
    confirmed: bool = False


class CommandExecuteResult(BaseModel):
    command: str
    status: str  # Completed, Awaiting Confirmation, Denied, Failed
    exit_code: Optional[int] = None
    stdout: str
    stderr: str
    execution_time_ms: float
    requires_confirmation: bool = False
    warning: Optional[str] = None


# ==============================================================================
# Research & Document Schemas
# ==============================================================================
class ResearchRequest(BaseModel):
    topic: str
    academic_style: Optional[str] = "APA"  # APA, IEEE, Harvard
    depth: Optional[str] = "comprehensive"  # overview, comprehensive, rigorous


class ResearchReportOut(BaseModel):
    id: str
    topic: str
    title: str
    outline_json: List[str]
    content_markdown: str
    references_json: List[Dict[str, Any]]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentOut(BaseModel):
    id: str
    file_name: str
    file_type: str
    file_size: int
    summary: Optional[str] = None
    chunk_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentQARequest(BaseModel):
    document_ids: List[str]
    question: str


# ==============================================================================
# Voice & Automation Schemas
# ==============================================================================
class SynthesizeRequest(BaseModel):
    text: str
    voice: Optional[str] = "alloy"
    format: Optional[str] = "mp3"


class AutomationActionCreate(BaseModel):
    action_name: str
    parameters: Dict[str, Any]
    confirmed: bool = False


class AutomationActionOut(BaseModel):
    id: str
    action_name: str
    parameters_json: Dict[str, Any]
    risk_level: str
    requires_approval: bool
    status: str
    result_json: Dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True


# ==============================================================================
# Task Orchestration Schemas
# ==============================================================================
class TaskCreate(BaseModel):
    task_type: str
    title: str
    description: Optional[str] = None
    project_id: Optional[str] = None


class TaskOut(BaseModel):
    id: str
    task_type: str
    title: str
    description: Optional[str] = None
    status: str
    progress: float
    plan_json: List[Dict[str, Any]]
    result_json: Dict[str, Any]
    error_message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
