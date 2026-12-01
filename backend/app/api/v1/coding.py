"""
NOVA AI - Coding Agent API Endpoints
Provides code explanation, repository structure analysis, static bug detection,
unified diff reviews, and controlled sandboxed command execution.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from app.schemas.schemas import (
    CodeExplainRequest, RepoAnalyzeRequest, BugDetectResponse,
    PatchApplyRequest, CommandExecuteRequest, CommandExecuteResult
)
from app.services.coding_service import coding_service
from app.services.command_sandbox import command_sandbox
from app.api.deps import get_current_user

router = APIRouter(prefix="/coding", tags=["Coding Agent"])


@router.post("/explain")
async def explain_code(
    payload: CodeExplainRequest,
    current_user=Depends(get_current_user)
):
    return await coding_service.explain_code(
        code=payload.code,
        language=payload.language or "python",
        query=payload.query
    )


@router.post("/analyze-repo")
async def analyze_repo(
    payload: RepoAnalyzeRequest,
    current_user=Depends(get_current_user)
):
    try:
        return coding_service.analyze_repository(payload.directory_path)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Repository analysis failed: {str(e)}"
        )


@router.post("/detect-bugs", response_model=BugDetectResponse)
async def detect_bugs(
    payload: CodeExplainRequest,
    current_user=Depends(get_current_user)
):
    issues = coding_service.detect_bugs_static(
        code=payload.code,
        language=payload.language or "python"
    )
    summary = f"Detected {len(issues)} finding(s) via AST and static heuristic inspection."
    return BugDetectResponse(issues=issues, summary=summary)


@router.post("/diff")
async def generate_diff(
    payload: PatchApplyRequest,
    current_user=Depends(get_current_user)
):
    return coding_service.generate_unified_diff(
        original_code=payload.original_code,
        modified_code=payload.modified_code,
        file_path=payload.file_path
    )


@router.post("/execute", response_model=CommandExecuteResult)
async def execute_command(
    payload: CommandExecuteRequest,
    current_user=Depends(get_current_user)
):
    res = await command_sandbox.execute_command(
        command=payload.command,
        cwd=payload.cwd,
        confirmed=payload.confirmed
    )
    return res
