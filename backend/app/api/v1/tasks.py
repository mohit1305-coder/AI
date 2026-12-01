"""
NOVA AI - Task Orchestration API Endpoints
Manages task creation, plan generation, and lifecycle state tracking.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.models.entities import User
from app.schemas.schemas import TaskCreate, TaskOut
from app.services.task_orchestrator import task_orchestrator
from app.api.deps import get_current_user

router = APIRouter(prefix="/tasks", tags=["Task Orchestrator"])


@router.post("", response_model=TaskOut)
async def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await task_orchestrator.create_task(
        db=db,
        user=current_user,
        task_type=payload.task_type,
        title=payload.title,
        description=payload.description,
        project_id=payload.project_id
    )


@router.get("", response_model=List[TaskOut])
async def list_tasks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await task_orchestrator.list_tasks(db, current_user)


@router.get("/{task_id}", response_model=TaskOut)
async def get_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    task = await task_orchestrator.get_task_detail(db, task_id, current_user)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    return task


@router.post("/{task_id}/plan")
async def generate_task_plan(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    task = await task_orchestrator.get_task_detail(db, task_id, current_user)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    plan = await task_orchestrator.generate_plan(db, task)
    return {"task_id": task.id, "status": task.status, "plan": plan}


@router.post("/{task_id}/cancel")
async def cancel_task(
    task_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    task = await task_orchestrator.get_task_detail(db, task_id, current_user)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.status = "Cancelled"
    await db.commit()
    return {"message": "Task cancelled successfully."}
