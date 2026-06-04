"""Competitor Intelligence Radar API."""

from fastapi import APIRouter
from pydantic import BaseModel
from dataclasses import asdict

from app.services.monitoring.competitor_radar import CompetitorRadar

router = APIRouter()


class RadarScanRequest(BaseModel):
    brand_name: str
    competitors: list[str]
    industry: str = ""
    test_prompts: list[str] = []
    engines: list[str] = []
    mode: str = "quick"  # quick or full


@router.post("/scan")
async def competitor_scan(data: RadarScanRequest):
    """
    Run competitive intelligence scan.

    Modes:
    - quick: LLM-based analysis (fast, lower cost)
    - full: Multi-engine real query scan (slower, more accurate)
    """
    if not data.brand_name or not data.competitors:
        return {"error": "品牌名称和竞品列表不能为空"}

    radar = CompetitorRadar(
        brand_name=data.brand_name,
        competitors=data.competitors,
        industry=data.industry,
    )

    if data.mode == "full":
        report = await radar.scan(
            test_prompts=data.test_prompts or None,
            engines=data.engines or None,
        )
    else:
        report = await radar.quick_scan()

    return {
        "brand_name": report.brand_name,
        "brand_profile": asdict(report.brand_profile),
        "competitors": [asdict(c) for c in report.competitors],
        "market_insights": report.market_insights,
        "strategy_suggestions": report.strategy_suggestions,
        "engine_breakdown": report.engine_breakdown,
    }
