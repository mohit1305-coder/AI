"""
NOVA AI - Academic Research Assistant API Endpoints
Runs 12-step literature reviews, formats academic references, and exports publications.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database.session import get_db
from app.models.entities import ResearchReport, User
from app.schemas.schemas import ResearchRequest, ResearchReportOut
from app.services.research_service import research_service
from app.api.deps import get_current_user

router = APIRouter(prefix="/research", tags=["Research Assistant"])


@router.post("/create", response_model=ResearchReportOut)
async def create_research(
    payload: ResearchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    try:
        report = await research_service.execute_12_step_research(
            db=db,
            user=current_user,
            topic=payload.topic,
            academic_style=payload.academic_style or "APA"
        )
        return report
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Research synthesis failed: {str(e)}"
        )


@router.get("/{report_id}", response_model=ResearchReportOut)
async def get_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(ResearchReport).where(
        ResearchReport.id == report_id,
        ResearchReport.user_id == current_user.id
    )
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Research report not found.")
    return report


@router.get("/{report_id}/export")
async def export_report(
    report_id: str,
    format: str = "markdown",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(ResearchReport).where(
        ResearchReport.id == report_id,
        ResearchReport.user_id == current_user.id
    )
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Research report not found.")

    return research_service.export_report(report, export_format=format)
