"""AI Search Simulator API — SSE streaming endpoint for DAG reasoning visualization."""

import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.services.vrag.vrag_engine import GeoVRAGEngine

router = APIRouter()


class SimulateRequest(BaseModel):
    brand_name: str
    prompt: str
    competitors: list[str] = []
    knowledge_context: str = ""


@router.post("/simulate")
async def simulate_ai_search(data: SimulateRequest):
    """
    Run an AI search simulation and stream results via SSE.

    Simulates how AI engines discover and cite brand content
    using a DAG-based reasoning process (inspired by VimRAG).
    """
    if not data.brand_name.strip() or not data.prompt.strip():
        raise HTTPException(status_code=400, detail="品牌名称和测试 Prompt 不能为空")

    engine = GeoVRAGEngine(
        brand_name=data.brand_name,
        competitors=data.competitors,
    )

    async def event_stream():
        try:
            async for event in engine.simulate(
                prompt=data.prompt,
                knowledge_context=data.knowledge_context,
            ):
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'event': 'error', 'data': str(e)}, ensure_ascii=False)}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/simulate/sync")
async def simulate_ai_search_sync(data: SimulateRequest):
    """
    Run an AI search simulation synchronously (non-streaming).
    Returns complete results at once — useful for programmatic access.
    """
    if not data.brand_name.strip() or not data.prompt.strip():
        raise HTTPException(status_code=400, detail="品牌名称和测试 Prompt 不能为空")

    engine = GeoVRAGEngine(
        brand_name=data.brand_name,
        competitors=data.competitors,
    )

    nodes = []
    result_data = None

    async for event in engine.simulate(
        prompt=data.prompt,
        knowledge_context=data.knowledge_context,
    ):
        if event["event"] == "node":
            nodes.append(event["data"])
        elif event["event"] == "result":
            result_data = event["data"]

    return {
        "nodes": nodes,
        "result": result_data,
    }
