"""
NOVA AI - API Dependencies and Authentication Middleware
Handles JWT Bearer extraction and local user fallback.
"""
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database.session import get_db
from app.models.entities import User, UserPreference
from app.core.security import decode_access_token, get_password_hash
from app.core.config import settings

security_bearer = HTTPBearer(auto_error=False)

LOCAL_DEFAULT_EMAIL = "local@nova.ai"


async def get_or_create_local_user(db: AsyncSession) -> User:
    """Retrieve or automatically initialize a local default user for zero-config offline mode."""
    stmt = select(User).where(User.email == LOCAL_DEFAULT_EMAIL)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    
    if not user:
        user = User(
            email=LOCAL_DEFAULT_EMAIL,
            hashed_password=get_password_hash("novalocalpassword123"),
            full_name="NOVA Local User",
            is_active=True,
            is_admin=True
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        # Initialize preferences
        pref = UserPreference(
            user_id=user.id,
            theme="dark",
            default_provider=settings.DEFAULT_AI_PROVIDER,
            default_model=settings.DEFAULT_AI_MODEL,
            local_mode_enabled=settings.ENABLE_LOCAL_AI_MODE
        )
        db.add(pref)
        await db.commit()
    return user


async def get_current_user(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Authenticate user via Bearer JWT.
    If no token is provided in development mode, gracefully falls back to local user.
    """
    if auth and auth.credentials:
        user_id = decode_access_token(auth.credentials)
        if user_id:
            stmt = select(User).where(User.id == user_id)
            res = await db.execute(stmt)
            user = res.scalar_one_or_none()
            if user and user.is_active:
                return user

    # Development / Local mode fallback
    if settings.APP_ENV == "development" or settings.ENABLE_LOCAL_AI_MODE:
        return await get_or_create_local_user(db)

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required. Please provide a valid token or log in.",
        headers={"WWW-Authenticate": "Bearer"},
    )
