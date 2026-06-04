"""GEO Health Check service — evaluates a website's AI-search-friendliness.

Based on 2026 GEO frontier research: entity authority, answer-first structure,
Schema.org coverage, llms.txt deployment, and multimodal readiness.
"""

import re
import json
from dataclasses import dataclass
from typing import Optional

from app.services.llm import chat_completion


@dataclass
class HealthDimension:
    name: str
    score: float  # 0-100
    status: str   # pass, warn, fail
    detail: str
    category: str  # technical, content, authority, multimodal


@dataclass
class GEOHealthReport:
    url: str
    overall_score: float
    dimensions: list[HealthDimension]
    priority_actions: list[str]


class GEOHealthChecker:
    """
    Evaluates a website's readiness for AI search engine citation.

    10 dimensions across 4 categories:
    - Technical Foundation: robots.txt, llms.txt, Schema.org, page speed
    - Content Structure: answer-first, modular format, entity clarity
    - Authority Signals: citations, freshness, original data
    - Multimodal: image alt text, video transcripts
    """

    async def check_url(self, url: str, page_content: str | None = None) -> GEOHealthReport:
        """
        Run a comprehensive GEO health check on a URL.

        Args:
            url: The website URL to analyze
            page_content: Optional pre-fetched page content (HTML/text)

        Returns:
            GEOHealthReport with 10 dimensional scores and actionable suggestions
        """
        if page_content:
            return await self._analyze_content(url, page_content)
        else:
            return await self._analyze_url_with_llm(url)

    async def _analyze_url_with_llm(self, url: str) -> GEOHealthReport:
        """Use LLM to analyze a URL's GEO readiness."""
        prompt = f"""你是 GEO（生成式引擎优化）专家。请评估以下 URL 的 AI 搜索引擎友好度。

URL: {url}

请从以下 10 个维度进行评估，每个维度给出 0-100 分和具体说明。
请严格以 JSON 格式返回：

{{
  "dimensions": [
    {{"name": "robots.txt 配置", "category": "technical", "score": 分数, "detail": "评估说明"}},
    {{"name": "llms.txt 部署", "category": "technical", "score": 分数, "detail": "评估说明"}},
    {{"name": "Schema.org 标注", "category": "technical", "score": 分数, "detail": "评估说明"}},
    {{"name": "页面加载性能", "category": "technical", "score": 分数, "detail": "评估说明"}},
    {{"name": "答案前置结构", "category": "content", "score": 分数, "detail": "评估说明"}},
    {{"name": "模块化格式", "category": "content", "score": 分数, "detail": "评估说明"}},
    {{"name": "实体命名一致性", "category": "content", "score": 分数, "detail": "评估说明"}},
    {{"name": "内容时效性", "category": "authority", "score": 分数, "detail": "评估说明"}},
    {{"name": "权威引用来源", "category": "authority", "score": 分数, "detail": "评估说明"}},
    {{"name": "图片 Alt 描述", "category": "multimodal", "score": 分数, "detail": "评估说明"}}
  ],
  "priority_actions": ["优先改进动作1", "优先改进动作2", "优先改进动作3"]
}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3, max_tokens=1200,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return self._parse_report(url, data)
        except Exception:
            pass

        return self._default_report(url)

    async def _analyze_content(self, url: str, content: str) -> GEOHealthReport:
        """Analyze pre-fetched page content."""
        truncated = content[:3000]
        prompt = f"""分析以下网页内容的 GEO（AI 搜索引擎优化）友好度。

URL: {url}
内容摘要:
---
{truncated}
---

请从以下 10 个维度评分（0-100），以 JSON 格式返回：
{{
  "dimensions": [
    {{"name": "robots.txt 配置", "category": "technical", "score": 分数, "detail": "具体评估"}},
    {{"name": "llms.txt 部署", "category": "technical", "score": 分数, "detail": "具体评估"}},
    {{"name": "Schema.org 标注", "category": "technical", "score": 分数, "detail": "具体评估"}},
    {{"name": "页面加载性能", "category": "technical", "score": 分数, "detail": "具体评估"}},
    {{"name": "答案前置结构", "category": "content", "score": 分数, "detail": "具体评估"}},
    {{"name": "模块化格式", "category": "content", "score": 分数, "detail": "具体评估"}},
    {{"name": "实体命名一致性", "category": "content", "score": 分数, "detail": "具体评估"}},
    {{"name": "内容时效性", "category": "authority", "score": 分数, "detail": "具体评估"}},
    {{"name": "权威引用来源", "category": "authority", "score": 分数, "detail": "具体评估"}},
    {{"name": "图片 Alt 描述", "category": "multimodal", "score": 分数, "detail": "具体评估"}}
  ],
  "priority_actions": ["建议1", "建议2", "建议3"]
}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3, max_tokens=1200,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return self._parse_report(url, data)
        except Exception:
            pass

        return self._default_report(url)

    def _parse_report(self, url: str, data: dict) -> GEOHealthReport:
        dimensions = []
        for d in data.get("dimensions", []):
            score = min(100, max(0, float(d.get("score", 50))))
            status = "pass" if score >= 70 else ("warn" if score >= 40 else "fail")
            dimensions.append(HealthDimension(
                name=d.get("name", ""),
                score=score,
                status=status,
                detail=d.get("detail", ""),
                category=d.get("category", "content"),
            ))

        overall = round(sum(d.score for d in dimensions) / len(dimensions), 1) if dimensions else 0
        actions = data.get("priority_actions", ["完善 llms.txt 文件", "优化 Schema 标注", "前置核心答案"])

        return GEOHealthReport(
            url=url, overall_score=overall,
            dimensions=dimensions, priority_actions=actions[:5],
        )

    def _default_report(self, url: str) -> GEOHealthReport:
        return GEOHealthReport(
            url=url, overall_score=50.0,
            dimensions=[
                HealthDimension("robots.txt 配置", 50, "warn", "无法自动检测，建议手动验证", "technical"),
                HealthDimension("llms.txt 部署", 0, "fail", "建议创建 llms.txt 文件", "technical"),
                HealthDimension("Schema.org 标注", 30, "fail", "建议添加 JSON-LD 结构化数据", "technical"),
                HealthDimension("页面加载性能", 60, "warn", "建议优化图片和资源加载", "technical"),
                HealthDimension("答案前置结构", 50, "warn", "建议在前 150 字给出直接答案", "content"),
                HealthDimension("模块化格式", 60, "warn", "建议使用清晰的标题层级和列表", "content"),
                HealthDimension("实体命名一致性", 50, "warn", "建议统一品牌名称表述", "content"),
                HealthDimension("内容时效性", 50, "warn", "建议定期更新内容", "authority"),
                HealthDimension("权威引用来源", 40, "fail", "建议增加权威来源引用", "authority"),
                HealthDimension("图片 Alt 描述", 40, "fail", "建议为图片添加描述性 alt 文本", "multimodal"),
            ],
            priority_actions=["创建 llms.txt 文件", "添加 Schema.org JSON-LD 标注", "优化首段内容前置答案"],
        )
