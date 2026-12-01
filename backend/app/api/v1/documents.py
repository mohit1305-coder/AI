"""
NOVA AI - Document Assistant API Endpoints
Handles document uploads (PDF, DOCX, TXT, MD, Code), text chunking, and grounded Q&A.
"""
from typing import List
import os
import uuid
import aiofiles
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database.session import get_db
from app.models.entities import UploadedDocument, User
from app.schemas.schemas import DocumentOut, DocumentQARequest
from app.services.document_service import document_service
from app.api.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/documents", tags=["Document Assistant"])


@router.post("/upload", response_model=DocumentOut)
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Validate extension
    file_name = file.filename or "uploaded_file"
    _, ext = os.path.splitext(file_name)
    allowed_exts = {".pdf", ".docx", ".txt", ".md", ".json", ".csv", ".py", ".ts", ".js", ".html"}
    if ext.lower() not in allowed_exts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Supported: {', '.join(sorted(allowed_exts))}"
        )

    # Save to local storage
    saved_filename = f"doc_{uuid.uuid4().hex[:12]}{ext}"
    saved_path = os.path.join(settings.UPLOADS_DIR, saved_filename)

    file_bytes = await file.read()
    file_size = len(file_bytes)

    if file_size > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum upload size limit ({settings.MAX_UPLOAD_SIZE_MB} MB)."
        )

    async with aiofiles.open(saved_path, "wb") as f:
        await f.write(file_bytes)

    doc = await document_service.ingest_document(
        db=db,
        user=current_user,
        file_name=file_name,
        file_path=saved_path,
        file_type=ext.lstrip("."),
        file_size=file_size
    )
    return doc


@router.get("/list", response_model=List[DocumentOut])
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(UploadedDocument)
        .where(UploadedDocument.user_id == current_user.id)
        .order_by(UploadedDocument.created_at.desc())
    )
    res = await db.execute(stmt)
    return list(res.scalars().all())


@router.post("/ask")
async def ask_document_question(
    payload: DocumentQARequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await document_service.answer_document_question(
        db=db,
        user=current_user,
        document_ids=payload.document_ids,
        question=payload.question
    )


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(UploadedDocument).where(
        UploadedDocument.id == doc_id,
        UploadedDocument.user_id == current_user.id
    )
    res = await db.execute(stmt)
    doc = res.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except Exception:
            pass

    await db.delete(doc)
    await db.commit()
    return {"message": "Document deleted successfully."}
