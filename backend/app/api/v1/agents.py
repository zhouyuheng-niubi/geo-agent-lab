import uuid
import json
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.database import get_db
from app.models.agent import AgentConfig, AgentSession
from app.schemas.agent import AgentCreate, AgentUpdate, ChatRequest
from app.services.agent.orchestrator import AgentOrchestrator
from app.services.llm import chat_completion_stream


class BatchTestRequest(BaseModel):
    prompts: list[str]

router = APIRouter()


@router.get("")
async def list_agents(project_id: str = Query(None), db: AsyncSession = Depends(get_db)):
    query = select(AgentConfig).order_by(AgentConfig.created_at.desc())
    if project_id:
        query = query.where(AgentConfig.project_id == project_id)
    result = await db.execute(query)
    agents = result.scalars().all()
    return [
        {
            "id": a.id, "project_id": a.project_id, "name": a.name,
            "persona": a.persona, "style": a.style,
            "knowledge_base_ids": a.knowledge_base_ids or [],
            "prompt_template": a.prompt_template,
            "response_strategy": a.response_strategy or {},
            "safety_rules": a.safety_rules or {},
            "geo_strategies": a.geo_strategies or {},
            "status": a.status, "created_at": str(a.created_at),
        }
        for a in agents
    ]


@router.post("")
async def create_agent(data: AgentCreate, db: AsyncSession = Depends(get_db)):
    agent = AgentConfig(
        project_id=data.project_id, name=data.name, persona=data.persona,
        style=data.style, knowledge_base_ids=data.knowledge_base_ids,
        prompt_template=data.prompt_template, response_strategy=data.response_strategy,
        safety_rules=data.safety_rules, geo_strategies=data.geo_strategies,
    )
    db.add(agent)
    await db.commit()
    await db.refresh(agent)
    return {"id": agent.id, "project_id": agent.project_id, "name": agent.name,
            "status": agent.status, "created_at": str(agent.created_at)}


@router.get("/{agent_id}")
async def get_agent(agent_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentConfig).where(AgentConfig.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {
        "id": agent.id, "project_id": agent.project_id, "name": agent.name,
        "persona": agent.persona, "style": agent.style,
        "knowledge_base_ids": agent.knowledge_base_ids or [],
        "prompt_template": agent.prompt_template,
        "response_strategy": agent.response_strategy or {},
        "safety_rules": agent.safety_rules or {},
        "geo_strategies": agent.geo_strategies or {},
        "status": agent.status, "created_at": str(agent.created_at),
    }


@router.put("/{agent_id}")
async def update_agent(agent_id: str, data: AgentUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentConfig).where(AgentConfig.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(agent, key, value)
    await db.commit()
    await db.refresh(agent)
    return {"id": agent.id, "name": agent.name, "status": agent.status}


@router.post("/{agent_id}/chat")
async def chat_with_agent(agent_id: str, data: ChatRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentConfig).where(AgentConfig.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    session_id = data.session_id or str(uuid.uuid4())
    orchestrator = AgentOrchestrator({
        "persona": agent.persona, "style": agent.style,
        "knowledge_base_ids": agent.knowledge_base_ids or [],
        "response_strategy": agent.response_strategy or {},
        "safety_rules": agent.safety_rules or {},
        "geo_strategies": agent.geo_strategies or {},
    })
    response = await orchestrator.process(data.message)

    session = AgentSession(
        agent_id=agent_id,
        messages=[{"role": "user", "content": data.message}, {"role": "assistant", "content": response.answer}],
        session_type="test",
    )
    db.add(session)
    await db.commit()

    return {
        "reply": {
            "id": str(uuid.uuid4()), "role": "assistant", "content": response.answer,
            "sources": response.sources, "timestamp": str(session.created_at),
        },
        "session_id": session_id,
    }


@router.post("/{agent_id}/chat/stream")
async def chat_with_agent_stream(agent_id: str, data: ChatRequest, db: AsyncSession = Depends(get_db)):
    """SSE streaming chat — sends text chunks as they are generated by the LLM."""
    result = await db.execute(select(AgentConfig).where(AgentConfig.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    session_id = data.session_id or str(uuid.uuid4())
    orchestrator = AgentOrchestrator({
        "persona": agent.persona, "style": agent.style,
        "knowledge_base_ids": agent.knowledge_base_ids or [],
        "response_strategy": agent.response_strategy or {},
        "safety_rules": agent.safety_rules or {},
        "geo_strategies": agent.geo_strategies or {},
    })

    system_prompt = orchestrator._build_system_prompt()
    messages = [{"role": "system", "content": system_prompt}]
    messages.append({"role": "user", "content": data.message})

    full_answer_parts = []

    async def event_stream():
        try:
            async for chunk in chat_completion_stream(messages=messages, temperature=0.7, max_tokens=1500):
                full_answer_parts.append(chunk)
                yield f"data: {json.dumps({'type': 'chunk', 'content': chunk}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)}, ensure_ascii=False)}\n\n"

        # Send done signal with session_id
        yield f"data: {json.dumps({'type': 'done', 'session_id': session_id}, ensure_ascii=False)}\n\n"

    response = StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

    return response


@router.post("/{agent_id}/batch-test")
async def batch_test_agent(agent_id: str, data: BatchTestRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AgentConfig).where(AgentConfig.id == agent_id))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    orchestrator = AgentOrchestrator({
        "persona": agent.persona, "style": agent.style,
        "knowledge_base_ids": agent.knowledge_base_ids or [],
        "response_strategy": agent.response_strategy or {},
        "safety_rules": agent.safety_rules or {},
        "geo_strategies": agent.geo_strategies or {},
    })

    results = []
    for prompt in data.prompts:
        try:
            response = await orchestrator.process(prompt)
            answer = response.answer
            length = len(answer)
            score = min(1.0, round(length / 500, 2)) if length > 0 else 0.0
        except Exception as e:
            answer = f"Error: {str(e)}"
            score = 0.0

        results.append({"prompt": prompt, "response": answer, "score": score})

    avg_score = round(sum(r["score"] for r in results) / len(results), 2) if results else 0.0
    return {"results": results, "avg_score": avg_score}
