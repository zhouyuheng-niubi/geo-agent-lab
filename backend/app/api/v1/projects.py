from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.project import Project
from app.models.user import Organization
from app.models.knowledge import KnowledgeItem, KnowledgeBase
from app.models.agent import AgentConfig
from app.models.monitoring import PromptTemplate
from app.schemas.project import ProjectCreate, ProjectUpdate
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("")
async def list_projects(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.org_id == current_user.org_id).order_by(Project.created_at.desc())
    )
    projects = result.scalars().all()
    items = []
    for p in projects:
        kb_count = (await db.execute(
            select(func.count()).select_from(KnowledgeBase).where(KnowledgeBase.project_id == p.id)
        )).scalar() or 0
        agent_count = (await db.execute(
            select(func.count()).select_from(AgentConfig).where(AgentConfig.project_id == p.id)
        )).scalar() or 0
        prompt_count = (await db.execute(
            select(func.count()).select_from(PromptTemplate).where(PromptTemplate.project_id == p.id)
        )).scalar() or 0
        items.append({
            "id": p.id, "org_id": p.org_id, "name": p.name,
            "brand_name": p.brand_name, "industry": p.industry,
            "website_url": p.website_url, "competitors": p.competitors or [],
            "status": p.status, "created_at": str(p.created_at), "updated_at": str(p.updated_at),
            "knowledge_base_count": kb_count, "agent_count": agent_count, "prompt_count": prompt_count,
        })
    return items


@router.post("")
async def create_project(
    data: ProjectCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = Project(
        org_id=current_user.org_id,
        name=data.name,
        brand_name=data.brand_name,
        industry=data.industry,
        website_url=data.website_url,
        competitors=data.competitors,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return {
        "id": project.id, "org_id": project.org_id, "name": project.name,
        "brand_name": project.brand_name, "industry": project.industry,
        "website_url": project.website_url, "competitors": project.competitors or [],
        "status": project.status, "created_at": str(project.created_at), "updated_at": str(project.updated_at),
    }


@router.get("/{project_id}")
async def get_project(project_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return {
        "id": p.id, "org_id": p.org_id, "name": p.name,
        "brand_name": p.brand_name, "industry": p.industry,
        "website_url": p.website_url, "competitors": p.competitors or [],
        "status": p.status, "created_at": str(p.created_at), "updated_at": str(p.updated_at),
    }


@router.put("/{project_id}")
async def update_project(project_id: str, data: ProjectUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(project, key, value)
    await db.commit()
    await db.refresh(project)
    return {"id": project.id, "name": project.name, "status": project.status}


@router.delete("/{project_id}")
async def delete_project(project_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    await db.delete(project)
    await db.commit()
    return {"message": "Project deleted"}
