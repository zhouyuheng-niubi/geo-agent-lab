from pydantic import BaseModel
from typing import Optional


class KnowledgeBaseCreate(BaseModel):
    project_id: str
    name: str
    description: Optional[str] = None
    industry_category: Optional[str] = None


class CrawlRequest(BaseModel):
    url: str
    crawl_type: str = "single_page"
