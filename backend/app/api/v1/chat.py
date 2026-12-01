"""
NOVA AI - Chat and Conversation API Endpoints
Provides multi-turn messaging, Server-Sent Events (SSE) streaming, and conversation management.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.entities import User
from app.schemas.schemas import (
    ChatRequest, ConversationCreate, ConversationOut, ConversationDetail
)
from app.services.chat_service import chat_service
from app.api.deps import get_current_user

router = APIRouter(prefix="", tags=["Chat"])


@router.get("/conversations", response_model=List[ConversationOut])
async def list_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await chat_service.get_user_conversations(db, current_user)


@router.post("/conversations", response_model=ConversationOut)
async def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await chat_service.create_conversation(
        db,
        current_user,
        title=payload.title or "New Conversation",
        provider=payload.provider,
        model=payload.model,
        system_prompt=payload.system_prompt
    )


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    conv = await chat_service.get_conversation_detail(db, conversation_id, current_user)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.delete("/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    success = await chat_service.delete_conversation(db, conversation_id, current_user)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"message": "Conversation deleted successfully."}


@router.patch("/conversations/{conversation_id}/rename", response_model=ConversationOut)
async def rename_conversation(
    conversation_id: str,
    title: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    conv = await chat_service.rename_conversation(db, conversation_id, title, current_user)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.post("/chat")
async def chat(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Process a message and return the assistant response."""
    return await chat_service.process_chat(
        db=db,
        user=current_user,
        message_text=payload.message,
        conversation_id=payload.conversation_id,
        provider_name=payload.provider,
        model_name=payload.model,
        system_prompt=payload.system_prompt,
        attachments=payload.attachments
    )


@router.post("/chat/stream")
async def chat_stream(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Stream response tokens using Server-Sent Events (SSE)."""
    async def event_generator():
        async for chunk in chat_service.stream_text(
            db=db,
            user=current_user,
            message_text=payload.message,
            conversation_id=payload.conversation_id,
            provider_name=payload.provider,
            model_name=payload.model,
            system_prompt=payload.system_prompt
        ):
            # Encode chunk as SSE data
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
