from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.knowledge import KnowledgeBase, KnowledgeItem
from app.schemas.knowledge import KnowledgeBaseCreate, CrawlRequest

router = APIRouter()


@router.get("/bases")
async def list_knowledge_bases(project_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.project_id == project_id).order_by(KnowledgeBase.created_at.desc())
    )
    bases = result.scalars().all()
    return [
        {"id": b.id, "project_id": b.project_id, "name": b.name,
         "description": b.description, "industry_category": b.industry_category,
         "status": b.status, "created_at": str(b.created_at)}
        for b in bases
    ]


@router.post("/bases")
async def create_knowledge_base(data: KnowledgeBaseCreate, db: AsyncSession = Depends(get_db)):
    kb = KnowledgeBase(
        project_id=data.project_id, name=data.name,
        description=data.description, industry_category=data.industry_category,
    )
    db.add(kb)
    await db.commit()
    await db.refresh(kb)
    return {"id": kb.id, "name": kb.name, "status": kb.status, "created_at": str(kb.created_at)}


@router.post("/bases/{kb_id}/upload")
async def upload_document(kb_id: str, file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    import tempfile, os
    from app.services.knowledge.document_processor import DocumentProcessor

    result = await db.execute(select(KnowledgeBase).where(KnowledgeBase.id == kb_id))
    kb = result.scalar_one_or_none()
    if not kb:
        raise HTTPException(status_code=404, detail="Knowledge base not found")

    with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{file.filename}") as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        processor = DocumentProcessor()
        chunks = await processor.process(tmp_path, source_type="upload")
        item = KnowledgeItem(
            kb_id=kb_id, title=file.filename or "Untitled",
            content="\n".join(c.content for c in chunks),
            source_type="upload", chunk_count=len(chunks),
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return {"id": item.id, "title": item.title, "chunk_count": item.chunk_count, "status": "processed"}
    finally:
        os.unlink(tmp_path)


@router.get("/bases/{kb_id}/items")
async def list_knowledge_items(kb_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeItem).where(KnowledgeItem.kb_id == kb_id).order_by(KnowledgeItem.created_at.desc())
    )
    items = result.scalars().all()
    return [
        {"id": i.id, "kb_id": i.kb_id, "title": i.title,
         "content": i.content[:200], "source_type": i.source_type,
         "source_url": i.source_url, "chunk_count": i.chunk_count,
         "quality_score": i.quality_score, "created_at": str(i.created_at)}
        for i in items
    ]


@router.post("/bases/{kb_id}/crawl")
async def start_crawl(kb_id: str, data: CrawlRequest, db: AsyncSession = Depends(get_db)):
    return {"task_id": "mock-crawl-task", "status": "started", "url": data.url}


@router.get("/bases/{kb_id}/search")
async def search_knowledge(kb_id: str, q: str = "", db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(KnowledgeItem).where(KnowledgeItem.kb_id == kb_id).limit(20)
    )
    items = result.scalars().all()
    if q:
        items = [i for i in items if q.lower() in (i.title + i.content).lower()]
    return [
        {"id": i.id, "title": i.title, "content": i.content[:300],
         "source_type": i.source_type, "relevance_score": 0.85}
        for i in items[:10]
    ]
