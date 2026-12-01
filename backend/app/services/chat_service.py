"""
NOVA AI - Core Chat & Conversation Service
Handles multi-turn conversations, persistent history, context management, and streaming.
"""

from typing import AsyncGenerator, Dict, Any, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.entities import Conversation, Message, User
from app.providers.registry import registry
from app.core.config import settings


class ChatService:

    async def create_conversation(
        self,
        db: AsyncSession,
        user: User,
        title: str = "New Conversation",
        provider: Optional[str] = None,
        model: Optional[str] = None,
        system_prompt: Optional[str] = None
    ) -> Conversation:

        conv = Conversation(
            user_id=user.id,
            title=title,
            provider=provider or settings.DEFAULT_AI_PROVIDER,
            model=model or settings.DEFAULT_AI_MODEL,
            system_prompt=system_prompt
        )

        db.add(conv)
        await db.commit()
        await db.refresh(conv)

        return conv

    async def get_user_conversations(
        self,
        db: AsyncSession,
        user: User
    ) -> List[Conversation]:

        stmt = (
            select(Conversation)
            .where(Conversation.user_id == user.id)
            .order_by(Conversation.updated_at.desc())
        )

        res = await db.execute(stmt)

        return list(res.scalars().all())

    async def get_conversation_detail(
        self,
        db: AsyncSession,
        conv_id: str,
        user: User
    ) -> Optional[Conversation]:

        stmt = (
            select(Conversation)
            .options(selectinload(Conversation.messages))
            .where(
                Conversation.id == conv_id,
                Conversation.user_id == user.id
            )
        )

        res = await db.execute(stmt)

        return res.scalar_one_or_none()

    async def delete_conversation(
        self,
        db: AsyncSession,
        conv_id: str,
        user: User
    ) -> bool:

        conv = await self.get_conversation_detail(db, conv_id, user)

        if not conv:
            return False

        await db.delete(conv)
        await db.commit()

        return True

    async def rename_conversation(
        self,
        db: AsyncSession,
        conv_id: str,
        title: str,
        user: User
    ) -> Optional[Conversation]:

        conv = await self.get_conversation_detail(db, conv_id, user)

        if not conv:
            return None

        conv.title = title

        await db.commit()
        await db.refresh(conv)

        return conv

    async def _get_message_history(
        self,
        db: AsyncSession,
        conversation_id: str
    ) -> List[Dict[str, str]]:
        """
        Fetch conversation history using an explicit async query.
        Avoids async lazy-loading errors.
        """

        stmt = (
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.asc())
        )

        result = await db.execute(stmt)

        messages = result.scalars().all()

        return [
            {
                "role": message.role,
                "content": message.content
            }
            for message in messages
        ]

    async def process_chat(
        self,
        db: AsyncSession,
        user: User,
        message_text: str,
        conversation_id: Optional[str] = None,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None,
        system_prompt: Optional[str] = None,
        attachments: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """Process a chat turn and store both user and assistant messages."""

        conv = None

        if conversation_id:
            conv = await self.get_conversation_detail(
                db, conversation_id, user
            )

        if not conv:
            title = message_text[:30] + (
                "..." if len(message_text) > 30 else ""
            )

            conv = await self.create_conversation(
                db,
                user,
                title=title,
                provider=provider_name,
                model=model_name,
                system_prompt=system_prompt
            )

        # Record user message
        user_msg = Message(
            conversation_id=conv.id,
            role="user",
            content=message_text,
            attachments_json=attachments or []
        )

        db.add(user_msg)
        await db.commit()

        # Build history safely
        history_msgs = await self._get_message_history(
            db, conv.id
        )

        # Select provider
        chosen_provider = provider_name or conv.provider
        chosen_model = model_name or conv.model

        try:
            provider = registry.get_llm_provider(chosen_provider)

            reply_text = await provider.generate_text(
                messages=history_msgs,
                model=chosen_model,
                system_prompt=system_prompt or conv.system_prompt
            )

        except Exception as e:

            reply_text = (
                f"⚠️ **Provider Error ({chosen_provider})**: {str(e)}\n\n"
                "*Please check your API key configuration in Settings, "
                "or select another AI provider.*"
            )

        # Save assistant reply
        assistant_msg = Message(
            conversation_id=conv.id,
            role="assistant",
            content=reply_text,
            model=chosen_model
        )

        db.add(assistant_msg)

        await db.commit()
        await db.refresh(assistant_msg)

        return {
            "conversation_id": conv.id,
            "message": {
                "id": assistant_msg.id,
                "role": "assistant",
                "content": assistant_msg.content,
                "model": chosen_model,
                "created_at": assistant_msg.created_at
            }
        }

    async def stream_chat(
        self,
        db: AsyncSession,
        user: User,
        message_text: str,
        conversation_id: Optional[str] = None,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        """Stream assistant response chunks via SSE."""

        conv = None

        if conversation_id:
            conv = await self.get_conversation_detail(
                db, conversation_id, user
            )

        if not conv:
            title = message_text[:30] + (
                "..." if len(message_text) > 30 else ""
            )

            conv = await self.create_conversation(
                db,
                user,
                title=title,
                provider=provider_name,
                model=model_name,
                system_prompt=system_prompt
            )

        # Store user message
        user_msg = Message(
            conversation_id=conv.id,
            role="user",
            content=message_text
        )

        db.add(user_msg)
        await db.commit()

        # Build history safely
        history_msgs = await self._get_message_history(
            db, conv.id
        )

        # Select provider
        chosen_provider = provider_name or conv.provider
        chosen_model = model_name or conv.model

        try:
            provider = registry.get_llm_provider(chosen_provider)

            full_reply = []

            async for chunk in provider.stream_text(
                messages=history_msgs,
                model=chosen_model,
                system_prompt=system_prompt or conv.system_prompt
            ):
                full_reply.append(chunk)
                yield chunk

        except Exception as e:

            err = f"\n⚠️ Provider error: {str(e)}"

            full_reply = [err]

            yield err

        # Save completed response
        assistant_msg = Message(
            conversation_id=conv.id,
            role="assistant",
            content="".join(full_reply),
            model=chosen_model
        )

        db.add(assistant_msg)

        await db.commit()


chat_service = ChatService()
