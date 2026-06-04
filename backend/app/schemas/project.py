from pydantic import BaseModel
from typing import Optional


class ProjectCreate(BaseModel):
    name: str
    brand_name: str
    industry: str
    website_url: Optional[str] = None
    competitors: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    brand_name: Optional[str] = None
    industry: Optional[str] = None
    website_url: Optional[str] = None
    competitors: Optional[list[str]] = None
    status: Optional[str] = None
