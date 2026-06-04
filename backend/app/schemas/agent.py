from pydantic import BaseModel
from typing import Optional


class AgentCreate(BaseModel):
    project_id: str
    name: str
    persona: Optional[str] = None
    style: str = "professional"
    knowledge_base_ids: list[str] = []
    prompt_template: Optional[str] = None
    response_strategy: dict = {}
    safety_rules: dict = {}
    geo_strategies: dict = {}


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    persona: Optional[str] = None
    style: Optional[str] = None
    knowledge_base_ids: Optional[list[str]] = None
    prompt_template: Optional[str] = None
    response_strategy: Optional[dict] = None
    safety_rules: Optional[dict] = None
    geo_strategies: Optional[dict] = None
    status: Optional[str] = None


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
