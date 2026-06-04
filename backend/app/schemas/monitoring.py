from pydantic import BaseModel
from typing import Optional


class PromptCreate(BaseModel):
    project_id: str
    industry: Optional[str] = None
    category: Optional[str] = None
    prompt_text: str
    expected_mentions: list[str] = []
    tags: list[str] = []
    schedule: str = "daily"


class PromptResponse(BaseModel):
    id: str
    project_id: str
    industry: Optional[str]
    category: Optional[str]
    prompt_text: str
    expected_mentions: list[str]
    tags: list[str]
    schedule: str
    is_active: bool
    last_checked: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True


class RunCheckRequest(BaseModel):
    engines: Optional[list[str]] = None


class MonitorResultResponse(BaseModel):
    id: str
    project_id: str
    prompt_id: str
    engine_type: str
    response_text: str
    brand_mentioned: bool
    mention_position: Optional[str]
    mention_context: Optional[str]
    sentiment: Optional[str]
    sentiment_score: Optional[float]
    competitors_mentioned: list[str]
    analysis_json: dict
    created_at: str

    class Config:
        from_attributes = True
