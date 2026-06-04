from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.monitoring import PromptTemplate, MonitorResult
from app.models.project import Project
from app.models.knowledge import KnowledgeItem
from app.models.agent import AgentConfig
from app.schemas.monitoring import PromptCreate, RunCheckRequest
from app.services.monitoring.analyzer import ResponseAnalyzer
from app.services.monitoring.engine_clients import get_engine_client, get_available_engines

router = APIRouter()

DEFAULT_ENGINES = ["deepseek"]


# ─────────────────── Engines ───────────────────

@router.get("/engines")
async def list_engines():
    """Return all supported AI engines with availability status."""
    return get_available_engines()


# ─────────────────── Overview ───────────────────

@router.get("/overview")
async def monitoring_overview(project_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    prompt_count = (await db.execute(
        select(func.count()).select_from(PromptTemplate).where(PromptTemplate.project_id == project_id)
    )).scalar() or 0
    total_results = (await db.execute(
        select(func.count()).select_from(MonitorResult).where(MonitorResult.project_id == project_id)
    )).scalar() or 0
    mentioned = (await db.execute(
        select(func.count()).select_from(MonitorResult)
        .where(MonitorResult.project_id == project_id, MonitorResult.brand_mentioned == True)
    )).scalar() or 0
    inclusion_rate = (mentioned / total_results * 100) if total_results > 0 else 0
    avg_sentiment = (await db.execute(
        select(func.avg(MonitorResult.sentiment_score))
        .where(MonitorResult.project_id == project_id, MonitorResult.sentiment_score.isnot(None))
    )).scalar() or 0

    total_projects = (await db.execute(
        select(func.count()).select_from(Project)
    )).scalar() or 0
    total_knowledge_items = (await db.execute(
        select(func.count()).select_from(KnowledgeItem)
    )).scalar() or 0
    total_agents = (await db.execute(
        select(func.count()).select_from(AgentConfig)
    )).scalar() or 0

    recent_results = (await db.execute(
        select(MonitorResult)
        .where(MonitorResult.project_id == project_id)
        .order_by(MonitorResult.created_at.desc())
        .limit(5)
    )).scalars().all()
    recent_alerts = [
        {
            "id": r.id, "engine": r.engine_type,
            "brand_mentioned": r.brand_mentioned,
            "sentiment": r.sentiment,
            "created_at": str(r.created_at),
        }
        for r in recent_results if not r.brand_mentioned or r.sentiment == "negative"
    ]

    trend_results = (await db.execute(
        select(MonitorResult)
        .where(MonitorResult.project_id == project_id)
        .order_by(MonitorResult.created_at.desc())
        .limit(7)
    )).scalars().all()
    inclusion_trend = [
        {
            "date": str(r.created_at),
            "brand_mentioned": r.brand_mentioned,
            "sentiment_score": r.sentiment_score,
        }
        for r in reversed(trend_results)
    ]

    # Engine distribution: count results by engine type
    engine_dist_rows = (await db.execute(
        select(MonitorResult.engine_type, func.count())
        .where(MonitorResult.project_id == project_id)
        .group_by(MonitorResult.engine_type)
    )).all()
    engine_distribution = [{"engine": row[0], "count": row[1]} for row in engine_dist_rows]

    return {
        "total_projects": total_projects,
        "total_knowledge_items": total_knowledge_items,
        "total_agents": total_agents,
        "total_prompts_monitored": prompt_count, "avg_inclusion_rate": round(inclusion_rate, 1),
        "avg_sentiment_score": round(float(avg_sentiment), 2),
        "inclusion_trend": inclusion_trend, "engine_distribution": engine_distribution,
        "recent_alerts": recent_alerts, "top_prompts": [],
    }


# ─────────────────── Prompts ───────────────────

@router.get("/prompts")
async def list_prompts(project_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(PromptTemplate).where(PromptTemplate.project_id == project_id).order_by(PromptTemplate.created_at.desc())
    )
    prompts = result.scalars().all()
    return [
        {"id": p.id, "project_id": p.project_id, "industry": p.industry,
         "category": p.category, "prompt_text": p.prompt_text,
         "expected_mentions": p.expected_mentions or [], "tags": p.tags or [],
         "schedule": p.schedule, "is_active": p.is_active, "created_at": str(p.created_at)}
        for p in prompts
    ]


@router.post("/prompts")
async def create_prompt(data: PromptCreate, db: AsyncSession = Depends(get_db)):
    prompt = PromptTemplate(
        project_id=data.project_id, industry=data.industry, category=data.category,
        prompt_text=data.prompt_text, expected_mentions=data.expected_mentions,
        tags=data.tags, schedule=data.schedule,
    )
    db.add(prompt)
    await db.commit()
    await db.refresh(prompt)
    return {"id": prompt.id, "project_id": prompt.project_id,
            "prompt_text": prompt.prompt_text, "schedule": prompt.schedule,
            "is_active": prompt.is_active, "created_at": str(prompt.created_at)}


# ─────────────────── Run Check (multi-engine) ───────────────────

@router.post("/prompts/{prompt_id}/run")
async def run_prompt_check(prompt_id: str, data: RunCheckRequest = RunCheckRequest(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(PromptTemplate).where(PromptTemplate.id == prompt_id))
    prompt = result.scalar_one_or_none()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")

    engines = data.engines or DEFAULT_ENGINES
    results = []

    for engine_type in engines:
        try:
            client = get_engine_client(engine_type)
        except ValueError as e:
            results.append({"engine": engine_type, "error": str(e)})
            continue

        engine_response = await client.query(prompt.prompt_text)
        if engine_response.error:
            results.append({"engine": engine_type, "error": engine_response.error})
            continue

        analyzer = ResponseAnalyzer(
            brand_name=prompt.expected_mentions[0] if prompt.expected_mentions else "",
            competitors=[],
        )
        analysis = analyzer.analyze(engine_response)
        monitor_result = MonitorResult(
            project_id=prompt.project_id, prompt_id=prompt.id, engine_type=engine_type,
            response_text=engine_response.response_text,
            brand_mentioned=analysis.brand_mentioned, mention_position=analysis.mention_position,
            mention_context=analysis.mention_context, sentiment=analysis.sentiment,
            sentiment_score=analysis.sentiment_score,
            competitors_mentioned=analysis.competitors_mentioned, analysis_json=analysis.analysis_details,
        )
        db.add(monitor_result)
        results.append({
            "engine": engine_type,
            "brand_mentioned": analysis.brand_mentioned,
            "sentiment": analysis.sentiment,
            "sentiment_score": analysis.sentiment_score,
            "mention_position": analysis.mention_position,
            "response_text": engine_response.response_text[:300],
        })

    await db.commit()
    return results


# ─────────────────── Results ───────────────────

@router.get("/results")
async def list_results(project_id: str = Query(...), engine: str = Query(None), db: AsyncSession = Depends(get_db)):
    query = select(MonitorResult).where(MonitorResult.project_id == project_id).order_by(MonitorResult.created_at.desc()).limit(50)
    if engine:
        query = query.where(MonitorResult.engine_type == engine)
    result = await db.execute(query)
    items = result.scalars().all()
    return [
        {"id": r.id, "project_id": r.project_id, "prompt_id": r.prompt_id,
         "engine_type": r.engine_type, "response_text": r.response_text,
         "brand_mentioned": r.brand_mentioned, "mention_position": r.mention_position,
         "mention_context": r.mention_context, "sentiment": r.sentiment,
         "sentiment_score": r.sentiment_score, "competitors_mentioned": r.competitors_mentioned or [],
         "analysis_json": r.analysis_json or {}, "created_at": str(r.created_at)}
        for r in items
    ]


@router.get("/results/{result_id}")
async def get_result_detail(result_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(MonitorResult).where(MonitorResult.id == result_id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Result not found")
    return {
        "id": r.id, "project_id": r.project_id, "prompt_id": r.prompt_id,
        "engine_type": r.engine_type, "response_text": r.response_text,
        "brand_mentioned": r.brand_mentioned, "mention_position": r.mention_position,
        "mention_context": r.mention_context, "sentiment": r.sentiment,
        "sentiment_score": r.sentiment_score, "competitors_mentioned": r.competitors_mentioned or [],
        "analysis_json": r.analysis_json or {}, "created_at": str(r.created_at),
    }


# ─────────────────── Competitor Analysis ───────────────────

@router.get("/competitors")
async def competitor_analysis(project_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(MonitorResult).where(MonitorResult.project_id == project_id).limit(100))
    items = result.scalars().all()
    competitor_counts: dict[str, int] = {}
    for r in items:
        for c in (r.competitors_mentioned or []):
            competitor_counts[c] = competitor_counts.get(c, 0) + 1

    # Engine-level brand mention rates
    engine_stats: dict[str, dict] = {}
    for r in items:
        eng = r.engine_type or "unknown"
        if eng not in engine_stats:
            engine_stats[eng] = {"total": 0, "mentioned": 0}
        engine_stats[eng]["total"] += 1
        if r.brand_mentioned:
            engine_stats[eng]["mentioned"] += 1

    engine_mention_rates = {
        eng: round(s["mentioned"] / s["total"] * 100, 1) if s["total"] > 0 else 0
        for eng, s in engine_stats.items()
    }

    return {
        "total_checks": len(items),
        "competitor_mentions": competitor_counts,
        "engine_mention_rates": engine_mention_rates,
    }
