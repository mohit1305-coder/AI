"""
NOVA AI - Multi-Step Task Orchestration Layer
Coordinates autonomous workflows, manages state machines, generates structured execution plans,
and tracks progress across lifecycle states.
"""
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.models.entities import Task, TaskEvent, User
from app.providers.registry import registry


class TaskOrchestrator:
    async def create_task(
        self,
        db: AsyncSession,
        user: User,
        task_type: str,
        title: str,
        description: Optional[str] = None,
        project_id: Optional[str] = None
    ) -> Task:
        """Initialize a new task in Pending state."""
        task = Task(
            user_id=user.id,
            project_id=project_id,
            task_type=task_type,
            title=title,
            description=description,
            status="Pending",
            progress=0.0,
            plan_json=[],
            result_json={}
        )
        db.add(task)
        await db.commit()
        await db.refresh(task)

        # Log creation event
        event = TaskEvent(
            task_id=task.id,
            event_type="state_change",
            details=f"Task created with status Pending. Type: {task_type}"
        )
        db.add(event)
        await db.commit()

        return task

    async def generate_plan(
        self,
        db: AsyncSession,
        task: Task,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Transition task to Planning and synthesize a structured step-by-step execution plan."""
        task.status = "Planning"
        task.progress = 0.1
        await db.commit()

        system_prompt = (
            "You are NOVA Task Orchestrator. Given a user goal, break it down into 3-5 sequential, "
            "actionable steps. Return each step clearly formatted."
        )
        user_prompt = f"Goal: {task.title}\nDescription: {task.description or 'No extra details'}"

        provider = registry.get_llm_provider(provider_name)
        try:
            plan_text = await provider.generate_text(
                messages=[{"role": "user", "content": user_prompt}],
                model=model_name,
                system_prompt=system_prompt
            )
            # Parse plan into structured items
            steps = []
            for line in plan_text.splitlines():
                line_str = line.strip()
                if line_str and (line_str[0].isdigit() or line_str.startswith("- ")):
                    clean_step = line_str.lstrip("0123456789.- ")
                    steps.append({"step": clean_step, "status": "Pending"})
            if not steps:
                steps = [{"step": task.title, "status": "Pending"}]
        except Exception:
            steps = [
                {"step": "Analyze requirements and verify workspace assets", "status": "Pending"},
                {"step": "Execute core transformations and operations", "status": "Pending"},
                {"step": "Validate outcomes and generate final report", "status": "Pending"}
            ]

        task.plan_json = steps
        task.status = "Running"
        task.progress = 0.25
        await db.commit()
        await db.refresh(task)
        return steps

    async def advance_task_progress(
        self,
        db: AsyncSession,
        task: Task,
        step_index: int,
        step_status: str,
        result_payload: Optional[Dict[str, Any]] = None
    ) -> Task:
        """Update step progress, transition state, and record logs."""
        plan = list(task.plan_json or [])
        if 0 <= step_index < len(plan):
            plan[step_index]["status"] = step_status
            task.plan_json = plan

        completed_steps = sum(1 for s in plan if s.get("status") == "Completed")
        task.progress = round(completed_steps / max(len(plan), 1), 2)

        if completed_steps == len(plan):
            task.status = "Completed"
            task.progress = 1.0

        if result_payload:
            current_results = dict(task.result_json or {})
            current_results.update(result_payload)
            task.result_json = current_results

        event = TaskEvent(
            task_id=task.id,
            event_type="progress_update",
            details=f"Step {step_index + 1} marked as {step_status}. Overall progress: {int(task.progress * 100)}%"
        )
        db.add(event)
        await db.commit()
        await db.refresh(task)
        return task

    async def get_task_detail(self, db: AsyncSession, task_id: str, user: User) -> Optional[Task]:
        stmt = (
            select(Task)
            .options(selectinload(Task.events))
            .where(Task.id == task_id, Task.user_id == user.id)
        )
        res = await db.execute(stmt)
        return res.scalar_one_or_none()

    async def list_tasks(self, db: AsyncSession, user: User, limit: int = 20) -> List[Task]:
        stmt = (
            select(Task)
            .where(Task.user_id == user.id)
            .order_by(Task.created_at.desc())
            .limit(limit)
        )
        res = await db.execute(stmt)
        return list(res.scalars().all())


task_orchestrator = TaskOrchestrator()
