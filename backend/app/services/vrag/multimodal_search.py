"""Multimodal content analysis service using DashScope Qwen-VL API.

Supports image and PDF understanding for GEO content evaluation,
without requiring local GPU resources.
"""

import base64
import json
import re
from dataclasses import dataclass
from pathlib import Path

from openai import AsyncOpenAI
from app.config import get_settings
from app.services.llm import get_embed_client, chat_completion

settings = get_settings()


@dataclass
class MultimodalAnalysis:
    """Result of multimodal content analysis."""
    content_type: str  # image, pdf, video_frame
    description: str
    extracted_text: str
    geo_score: float
    alt_text_suggestion: str
    brand_mentions: list[str]
    tags: list[str]
    embedding: list[float] | None = None


class MultimodalAnalyzer:
    """Analyzes images, PDFs, and video frames for GEO optimization.

    Uses DashScope Qwen-VL API for multimodal understanding
    and DashScope text-embedding-v3 for generating embeddings.
    """

    def __init__(self):
        self.vl_client = AsyncOpenAI(
            api_key=settings.REDACTED_CREDENTIAL_NAME,
            base_url=settings.dashscope_base_url,
        )
        self.vl_model = settings.dashscope_vl_model

    async def analyze_image(
        self, image_path: str | None = None, image_url: str | None = None,
        image_base64: str | None = None, brand_name: str = ""
    ) -> MultimodalAnalysis:
        """Analyze an image for GEO AI-readiness.

        Accepts image via file path, URL, or base64 string.
        """
        # Build image content for Qwen-VL
        if image_base64:
            image_content = f"data:image/jpeg;base64,{image_base64}"
        elif image_path:
            image_content = self._encode_file(image_path)
        elif image_url:
            image_content = image_url
        else:
            raise ValueError("Must provide image_path, image_url, or image_base64")

        prompt = f"""分析这张图片，从 GEO（生成式引擎优化）角度进行评估。
{'目标品牌：' + brand_name if brand_name else ''}

请以 JSON 格式返回：
{{
    "description": "图片内容的详细描述（2-3句话）",
    "extracted_text": "图片中识别到的所有文字",
    "geo_score": 0-100的AI友好度评分,
    "alt_text_suggestion": "建议的alt标签文本（SEO+GEO优化）",
    "brand_mentions": ["图片中出现的品牌名称"],
    "tags": ["相关标签1", "标签2"]
}}"""

        try:
            response = await self.vl_client.chat.completions.create(
                model=self.vl_model,
                messages=[{
                    "role": "user",
                    "content": [
                        {"type": "image_url", "image_url": {"url": image_content}},
                        {"type": "text", "text": prompt},
                    ],
                }],
                temperature=0.3,
                max_tokens=800,
            )

            text = response.choices[0].message.content or ""
            json_match = re.search(r'\{[\s\S]*\}', text)
            if json_match:
                data = json.loads(json_match.group())
                return MultimodalAnalysis(
                    content_type="image",
                    description=data.get("description", ""),
                    extracted_text=data.get("extracted_text", ""),
                    geo_score=float(data.get("geo_score", 50)),
                    alt_text_suggestion=data.get("alt_text_suggestion", ""),
                    brand_mentions=data.get("brand_mentions", []),
                    tags=data.get("tags", []),
                )
        except Exception as e:
            return MultimodalAnalysis(
                content_type="image",
                description=f"分析失败: {str(e)}",
                extracted_text="",
                geo_score=0,
                alt_text_suggestion="",
                brand_mentions=[],
                tags=[],
            )

        return self._default_result("image")

    async def analyze_document(self, content: str, file_type: str = "pdf", brand_name: str = "") -> MultimodalAnalysis:
        """Analyze extracted document text for GEO optimization."""
        truncated = content[:3000]
        prompt = f"""分析以下{file_type.upper()}文档内容的 GEO AI 友好度。
{'目标品牌：' + brand_name if brand_name else ''}

文档内容：
---
{truncated}
---

请以 JSON 格式返回：
{{
    "description": "文档主题和内容概述",
    "geo_score": 0-100的AI搜索引擎友好度,
    "brand_mentions": ["提到的品牌"],
    "tags": ["关键主题标签"],
    "improvement_suggestions": ["GEO优化建议"]
}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3, max_tokens=600,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return MultimodalAnalysis(
                    content_type=file_type,
                    description=data.get("description", ""),
                    extracted_text=truncated[:500],
                    geo_score=float(data.get("geo_score", 50)),
                    alt_text_suggestion="",
                    brand_mentions=data.get("brand_mentions", []),
                    tags=data.get("tags", []),
                )
        except Exception:
            pass

        return self._default_result(file_type)

    async def generate_embedding(self, text: str) -> list[float]:
        """Generate text embedding using DashScope text-embedding-v3."""
        client = get_embed_client()
        response = await client.embeddings.create(
            model=settings.embedding_model,
            input=text,
        )
        return response.data[0].embedding

    async def analyze_and_embed(
        self, image_path: str | None = None, image_url: str | None = None,
        image_base64: str | None = None, brand_name: str = ""
    ) -> MultimodalAnalysis:
        """Analyze image AND generate embedding for the description."""
        analysis = await self.analyze_image(
            image_path=image_path, image_url=image_url,
            image_base64=image_base64, brand_name=brand_name,
        )
        if analysis.description:
            analysis.embedding = await self.generate_embedding(analysis.description)
        return analysis

    def _encode_file(self, file_path: str) -> str:
        """Encode a local file as base64 data URI."""
        path = Path(file_path)
        suffix = path.suffix.lower()
        mime_map = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
                    ".gif": "image/gif", ".webp": "image/webp", ".bmp": "image/bmp"}
        mime = mime_map.get(suffix, "image/jpeg")
        with open(path, "rb") as f:
            b64 = base64.b64encode(f.read()).decode()
        return f"data:{mime};base64,{b64}"

    def _default_result(self, content_type: str) -> MultimodalAnalysis:
        return MultimodalAnalysis(
            content_type=content_type, description="分析未完成",
            extracted_text="", geo_score=0, alt_text_suggestion="",
            brand_mentions=[], tags=[],
        )
