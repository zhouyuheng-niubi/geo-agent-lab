from pydantic import BaseModel
from typing import Optional


class ContentAnalyzeRequest(BaseModel):
    content: str
    url: Optional[str] = None


class ContentScoreResponse(BaseModel):
    completeness: float
    richness: float
    freshness: float
    authority: float
    ai_readability: float
    compatibility: float
    overall: float
    suggestions: list[str]


class FaqGenerateRequest(BaseModel):
    kb_id: str
    count: int = 5


class FaqItem(BaseModel):
    question: str
    answer: str


class FaqResponse(BaseModel):
    faqs: list[FaqItem]


class SchemaGenerateRequest(BaseModel):
    content: str
    schema_type: str


class LlmsTxtRequest(BaseModel):
    project_id: str
