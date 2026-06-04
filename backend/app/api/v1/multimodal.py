"""Multimodal content analysis API — image/PDF GEO analysis via DashScope Qwen-VL."""

import base64
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.services.vrag.multimodal_search import MultimodalAnalyzer

router = APIRouter()


class ImageURLRequest(BaseModel):
    image_url: str
    brand_name: str = ""


@router.post("/analyze/image")
async def analyze_image_upload(
    file: UploadFile = File(...),
    brand_name: str = Form(""),
):
    """Analyze an uploaded image for GEO AI-readiness using Qwen-VL."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="请上传图片文件")

    content = await file.read()
    if len(content) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=400, detail="图片大小不能超过 10MB")

    b64 = base64.b64encode(content).decode()

    analyzer = MultimodalAnalyzer()
    result = await analyzer.analyze_image(image_base64=b64, brand_name=brand_name)

    return {
        "content_type": result.content_type,
        "description": result.description,
        "extracted_text": result.extracted_text,
        "geo_score": result.geo_score,
        "alt_text_suggestion": result.alt_text_suggestion,
        "brand_mentions": result.brand_mentions,
        "tags": result.tags,
    }


@router.post("/analyze/image-url")
async def analyze_image_url(data: ImageURLRequest):
    """Analyze an image from URL for GEO AI-readiness."""
    if not data.image_url:
        raise HTTPException(status_code=400, detail="图片 URL 不能为空")

    analyzer = MultimodalAnalyzer()
    result = await analyzer.analyze_image(image_url=data.image_url, brand_name=data.brand_name)

    return {
        "content_type": result.content_type,
        "description": result.description,
        "extracted_text": result.extracted_text,
        "geo_score": result.geo_score,
        "alt_text_suggestion": result.alt_text_suggestion,
        "brand_mentions": result.brand_mentions,
        "tags": result.tags,
    }


@router.post("/analyze/document")
async def analyze_document(
    file: UploadFile = File(...),
    brand_name: str = Form(""),
):
    """Analyze a document (text/markdown) for GEO readiness."""
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")

    if not text.strip():
        raise HTTPException(status_code=400, detail="文档内容为空")

    file_type = "pdf" if file.filename and file.filename.endswith(".pdf") else "text"
    analyzer = MultimodalAnalyzer()
    result = await analyzer.analyze_document(text, file_type=file_type, brand_name=brand_name)

    return {
        "content_type": result.content_type,
        "description": result.description,
        "geo_score": result.geo_score,
        "brand_mentions": result.brand_mentions,
        "tags": result.tags,
    }
