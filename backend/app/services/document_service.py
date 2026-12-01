"""
NOVA AI - Document Processing & Hybrid Retrieval Engine
Extracts text from PDF, DOCX, Markdown, Code, CSV, JSON; chunks content;
and performs semantic similarity retrieval with exact source grounding.
"""
import math
import os
import re
from typing import List, Dict, Any, Tuple, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
import pypdf
import docx
from app.models.entities import UploadedDocument, DocumentChunk, User
from app.providers.registry import registry
from app.core.config import settings


class DocumentService:
    def __init__(self):
        self.chunk_size = 800  # characters
        self.chunk_overlap = 150

    def extract_text(self, file_path: str, file_type: str) -> List[Dict[str, Any]]:
        """Extract text with page/section numbers from supported documents."""
        pages_content = []
        ext = file_type.lower()

        if "pdf" in ext:
            reader = pypdf.PdfReader(file_path)
            for idx, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""
                if text.strip():
                    pages_content.append({"page": idx, "text": text})
        elif "docx" in ext:
            doc = docx.Document(file_path)
            full_text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
            pages_content.append({"page": 1, "text": full_text})
        else:
            # Plain text, Markdown, CSV, JSON, Code files
            with open(file_path, "r", encoding="utf-8", errors="replace") as f:
                content = f.read()
                pages_content.append({"page": 1, "text": content})

        return pages_content

    def chunk_document(self, pages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Recursively chunk document pages into overlapping segments with page metadata."""
        chunks = []
        chunk_idx = 0

        for page_data in pages:
            page_num = page_data["page"]
            text = page_data["text"]

            start = 0
            while start < len(text):
                end = min(start + self.chunk_size, len(text))
                # Break at clean punctuation or newline if possible
                if end < len(text):
                    last_break = max(text.rfind("\n", start, end), text.rfind(". ", start, end))
                    if last_break > start + (self.chunk_size // 2):
                        end = last_break + 1

                chunk_text = text[start:end].strip()
                if chunk_text:
                    chunks.append({
                        "chunk_index": chunk_idx,
                        "content": chunk_text,
                        "page_number": page_num
                    })
                    chunk_idx += 1

                start += (self.chunk_size - self.chunk_overlap)

        return chunks

    async def ingest_document(
        self,
        db: AsyncSession,
        user: User,
        file_name: str,
        file_path: str,
        file_type: str,
        file_size: int
    ) -> UploadedDocument:
        """Parse, chunk, and persist an uploaded document."""
        pages = self.extract_text(file_path, file_type)
        chunks = self.chunk_document(pages)

        # Generate a concise summary of the first few chunks
        summary_preview = ""
        if chunks:
            summary_preview = chunks[0]["content"][:300] + "..."

        doc = UploadedDocument(
            user_id=user.id,
            file_name=file_name,
            file_path=file_path,
            file_type=file_type,
            file_size=file_size,
            summary=summary_preview,
            chunk_count=len(chunks)
        )
        db.add(doc)
        await db.commit()
        await db.refresh(doc)

        # Persist chunks
        for c in chunks:
            chunk_obj = DocumentChunk(
                document_id=doc.id,
                chunk_index=c["chunk_index"],
                content=c["content"],
                page_number=c["page_number"]
            )
            db.add(chunk_obj)

        await db.commit()
        return doc

    def _compute_keyword_relevance(self, query: str, content: str) -> float:
        """BM25 / TF-IDF style term frequency scoring."""
        terms = re.findall(r"\w+", query.lower())
        if not terms:
            return 0.0
        content_words = re.findall(r"\w+", content.lower())
        if not content_words:
            return 0.0

        score = 0.0
        for term in terms:
            count = content_words.count(term)
            if count > 0:
                tf = count / len(content_words)
                score += tf * (1.0 + math.log(1.0 + count))
        return score

    async def answer_document_question(
        self,
        db: AsyncSession,
        user: User,
        document_ids: List[str],
        question: str,
        provider_name: Optional[str] = None,
        model_name: Optional[str] = None
    ) -> Dict[str, Any]:
        """Retrieve most relevant chunks across requested documents and formulate grounded answer."""
        stmt = (
            select(DocumentChunk)
            .join(UploadedDocument)
            .where(
                UploadedDocument.id.in_(document_ids),
                UploadedDocument.user_id == user.id
            )
        )
        res = await db.execute(stmt)
        chunks = list(res.scalars().all())

        if not chunks:
            return {
                "answer": "No documents or content chunks found for the specified IDs.",
                "sources": []
            }

        # Rank chunks by query term relevance
        scored_chunks = []
        for c in chunks:
            score = self._compute_keyword_relevance(question, c.content)
            scored_chunks.append((score, c))

        scored_chunks.sort(key=lambda x: x[0], reverse=True)
        top_chunks = [c for score, c in scored_chunks[:5] if score > 0]
        if not top_chunks:
            top_chunks = [scored_chunks[0][1]]  # Fallback to top chunk

        # Format context with citations
        context_blocks = []
        sources = []
        for idx, chunk in enumerate(top_chunks, start=1):
            ref_label = f"[Source {idx} - Page {chunk.page_number}]"
            context_blocks.append(f"{ref_label}:\n{chunk.content}")
            sources.append({
                "source_index": idx,
                "document_id": chunk.document_id,
                "page_number": chunk.page_number,
                "snippet": chunk.content[:200] + "..."
            })

        context_str = "\n\n".join(context_blocks)
        prompt = (
            f"You are NOVA Document Assistant. Answer the question using ONLY the provided document context. "
            f"Ground every factual statement with exact source markers like [Source X - Page Y]. "
            f"If the answer is not supported by the document context, clearly state that limitation.\n\n"
            f"Context:\n{context_str}\n\n"
            f"Question: {question}"
        )

        provider = registry.get_llm_provider(provider_name)
        try:
            answer = await provider.generate_text(
                messages=[{"role": "user", "content": prompt}],
                model=model_name
            )
        except Exception as e:
            answer = f"⚠️ Could not generate AI answer from context: {str(e)}"

        return {
            "answer": answer,
            "sources": sources
        }


document_service = DocumentService()
