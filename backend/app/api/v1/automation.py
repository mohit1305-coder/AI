"""
NOVA AI - Controlled Desktop Automation API Endpoints
Manages action discovery, approval confirmation workflows, and safety audit logging.
"""
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database.session import get_db
from app.models.entities import AutomationAction, AuditLog, User
from app.schemas.schemas import AutomationActionCreate, AutomationActionOut
from app.services.automation_service import automation_service
from app.api.deps import get_current_user

router = APIRouter(prefix="/automation", tags=["Automation"])


@router.get("/actions")
async def list_actions(current_user=Depends(get_current_user)):
    """Return all approved automation actions, schemas, and risk tiers."""
    return automation_service.list_available_actions()


@router.post("/execute")
async def execute_action(
    payload: AutomationActionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        return await automation_service.execute_action(
            db=db,
            user=current_user,
            action_name=payload.action_name,
            parameters=payload.parameters,
            confirmed=payload.confirmed
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Automation action failed: {str(e)}"
        )


@router.post("/confirm/{action_id}")
async def confirm_action(
    action_id: str,
    approve: bool = True,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(AutomationAction).where(
        AutomationAction.id == action_id,
        AutomationAction.user_id == current_user.id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="Pending action record not found.")

    if not approve:
        record.status = "Denied"
        record.result_json = {"message": "Action was explicitly denied by the user."}
        await db.commit()
        return {"action_id": record.id, "status": "Denied"}

    # Execute approved action
    return await automation_service.execute_action(
        db=db,
        user=current_user,
        action_name=record.action_name,
        parameters=record.parameters_json,
        confirmed=True
    )


@router.get("/audit")
async def get_audit_logs(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(AuditLog)
        .where(AuditLog.user_id == current_user.id)
        .order_by(AuditLog.created_at.desc())
        .limit(50)
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())
