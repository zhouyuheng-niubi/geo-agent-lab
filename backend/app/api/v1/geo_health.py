"""GEO Health Check API — website AI-readiness evaluation."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.services.content.geo_health import GEOHealthChecker

router = APIRouter()


class HealthCheckRequest(BaseModel):
    url: str
    page_content: Optional[str] = None


@router.post("/check")
async def run_health_check(data: HealthCheckRequest):
    """
    Run a comprehensive GEO health check on a URL.

    Evaluates 10 dimensions across 4 categories:
    - Technical: robots.txt, llms.txt, Schema.org, performance
    - Content: answer-first, modular format, entity clarity
    - Authority: citations, freshness
    - Multimodal: image alt text
    """
    if not data.url.strip():
        raise HTTPException(status_code=400, detail="URL 不能为空")

    checker = GEOHealthChecker()
    report = await checker.check_url(
        url=data.url,
        page_content=data.page_content,
    )

    return {
        "url": report.url,
        "overall_score": report.overall_score,
        "dimensions": [
            {
                "name": d.name,
                "score": d.score,
                "status": d.status,
                "detail": d.detail,
                "category": d.category,
            }
            for d in report.dimensions
        ],
        "priority_actions": report.priority_actions,
    }
