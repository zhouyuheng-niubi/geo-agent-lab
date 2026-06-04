from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.report import Report
from app.models.monitoring import MonitorResult
from app.services.llm import chat_completion

router = APIRouter()


class ReportGenerateRequest(BaseModel):
    project_id: str
    report_type: str
    date_range: Optional[dict] = None


@router.get("")
async def list_reports(project_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Report).where(Report.project_id == project_id).order_by(Report.created_at.desc())
    )
    reports = result.scalars().all()
    return [
        {"id": r.id, "project_id": r.project_id, "report_type": r.report_type,
         "title": r.title, "status": r.status, "created_at": str(r.created_at)}
        for r in reports
    ]


@router.post("/generate")
async def generate_report(data: ReportGenerateRequest, db: AsyncSession = Depends(get_db)):
    total_checks = (await db.execute(
        select(func.count()).select_from(MonitorResult)
        .where(MonitorResult.project_id == data.project_id)
    )).scalar() or 0

    mentioned_count = (await db.execute(
        select(func.count()).select_from(MonitorResult)
        .where(MonitorResult.project_id == data.project_id, MonitorResult.brand_mentioned == True)
    )).scalar() or 0

    brand_mention_rate = round((mentioned_count / total_checks * 100), 1) if total_checks > 0 else 0.0

    avg_sentiment = (await db.execute(
        select(func.avg(MonitorResult.sentiment_score))
        .where(MonitorResult.project_id == data.project_id, MonitorResult.sentiment_score.isnot(None))
    )).scalar() or 0.0

    stats = {
        "total_checks": total_checks,
        "brand_mention_rate": brand_mention_rate,
        "avg_sentiment": round(float(avg_sentiment), 2),
        "mentioned_count": mentioned_count,
    }

    try:
        prompt = (
            f"请根据以下GEO监测统计数据，生成一份简洁的{data.report_type}分析报告摘要（中文，200-400字）。\n"
            f"数据：总检测次数={total_checks}，品牌提及次数={mentioned_count}，"
            f"品牌提及率={brand_mention_rate}%，平均情感得分={stats['avg_sentiment']}（-1到1）。\n"
            f"请包含关键发现、趋势分析和改进建议。"
        )
        summary = await chat_completion(
            messages=[{"role": "user", "content": prompt}],
            temperature=0.7, max_tokens=800,
        )
    except Exception:
        summary = f"品牌提及率 {brand_mention_rate}%，共检测 {total_checks} 次，平均情感得分 {stats['avg_sentiment']}。"

    report_data = {**stats, "summary": summary}

    report = Report(
        project_id=data.project_id, report_type=data.report_type,
        title=f"{data.report_type} 报告", status="ready",
        data_json=report_data,
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return {"id": report.id, "title": report.title, "status": report.status, "created_at": str(report.created_at)}


@router.get("/{report_id}")
async def get_report(report_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.id == report_id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Report not found")
    return {
        "id": r.id, "project_id": r.project_id, "report_type": r.report_type,
        "title": r.title, "data_json": r.data_json or {},
        "status": r.status, "created_at": str(r.created_at),
    }


@router.get("/{report_id}/download")
async def download_report(report_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.id == report_id))
    r = result.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Report not found")
    return {
        "id": r.id,
        "title": r.title,
        "report_type": r.report_type,
        "data": r.data_json or {},
        "created_at": str(r.created_at),
    }
