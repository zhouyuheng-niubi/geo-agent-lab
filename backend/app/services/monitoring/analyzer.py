"""Enhanced response analyzer with LLM-powered deep analysis.

Replaces simple keyword-matching sentiment analysis with structured LLM analysis,
providing narrative role detection, recommendation strength scoring, and
actionable optimization suggestions.
"""

import json
import re
from dataclasses import dataclass, field

from app.services.monitoring.engine_clients.base import EngineResponse
from app.services.llm import chat_completion


@dataclass
class MentionAnalysis:
    brand_mentioned: bool
    mention_position: str | None
    mention_context: str | None
    sentiment: str
    sentiment_score: float
    competitors_mentioned: list[str]
    analysis_details: dict = field(default_factory=dict)


POSITIVE_KEYWORDS = [
    "recommend", "best", "excellent", "great", "top", "leading", "popular",
    "reliable", "innovative", "outstanding", "superior", "impressive",
    "推荐", "最佳", "优秀", "领先", "首选", "出色", "卓越", "可靠",
    "创新", "高效", "强大", "便捷", "好评", "优质", "一流",
]

NEGATIVE_KEYWORDS = [
    "worst", "bad", "poor", "avoid", "terrible", "unreliable", "inferior",
    "disappointing", "overpriced", "outdated", "risky", "lack",
    "差", "糟糕", "不推荐", "落后", "不足", "缺陷", "昂贵",
    "过时", "风险", "问题多", "不可靠", "不稳定", "劣质",
]


class ResponseAnalyzer:
    """Analyzes AI engine responses for brand mentions, sentiment, and competitive positioning.

    Uses a hybrid approach:
    - Fast rule-based analysis (always available, no LLM cost)
    - Optional LLM-powered deep analysis for richer insights
    """

    def __init__(self, brand_name: str, competitors: list[str] | None = None):
        self.brand_name = brand_name.lower()
        self.competitors = [c.lower() for c in (competitors or [])]

    def analyze(self, response: EngineResponse) -> MentionAnalysis:
        """Synchronous rule-based analysis (fast, no LLM cost)."""
        text = response.response_text.lower()

        brand_mentioned = self.brand_name in text if self.brand_name else False
        mention_position = self._find_position(text) if brand_mentioned else None
        mention_context = self._extract_context(text) if brand_mentioned else None
        competitors_found = [c for c in self.competitors if c in text]
        sentiment, sentiment_score = self._analyze_sentiment(text)

        return MentionAnalysis(
            brand_mentioned=brand_mentioned,
            mention_position=mention_position,
            mention_context=mention_context,
            sentiment=sentiment,
            sentiment_score=sentiment_score,
            competitors_mentioned=competitors_found,
            analysis_details={
                "response_length": len(response.response_text),
                "brand_count": text.count(self.brand_name) if self.brand_name else 0,
                "competitor_counts": {c: text.count(c) for c in competitors_found},
                "analysis_mode": "rule_based",
            },
        )

    async def analyze_deep(self, response: EngineResponse) -> MentionAnalysis:
        """LLM-powered deep analysis with narrative role and recommendation detection.

        Falls back to rule-based analysis if LLM call fails.
        """
        # Always run the fast rule-based analysis first
        basic = self.analyze(response)

        # If response is empty or brand name is empty, no need for LLM
        if not response.response_text.strip() or not self.brand_name:
            return basic

        try:
            return await self._llm_deep_analyze(response, basic)
        except Exception:
            return basic

    async def _llm_deep_analyze(self, response: EngineResponse, basic: MentionAnalysis) -> MentionAnalysis:
        """Run structured LLM analysis on the engine response."""
        truncated = response.response_text[:2000]
        competitors_str = "、".join(self.competitors) if self.competitors else "无"

        prompt = f"""你是一名 GEO（生成式引擎优化）分析专家。请分析以下 AI 搜索引擎的回答中，品牌"{self.brand_name}"的表现。

AI 引擎回答内容：
---
{truncated}
---

竞品品牌列表：{competitors_str}

请严格以 JSON 格式返回分析结果，不要添加其他内容：
{{
    "brand_mentioned": true/false,
    "mention_position": "first/early/middle/late/none",
    "sentiment": "positive/neutral/negative",
    "sentiment_score": -1.0到1.0之间的浮点数,
    "recommendation_strength": "strong/moderate/weak/none",
    "narrative_role": "主推荐/备选方案/对比参照/仅提及/负面案例/未出现",
    "citation_type": "直接推荐/间接提及/品类代表/未引用",
    "competitors_mentioned": ["竞品1", "竞品2"],
    "key_phrases": ["与品牌相关的关键描述语句1", "语句2"],
    "improvement_suggestions": ["优化建议1", "优化建议2"]
}}"""

        llm_response = await chat_completion(
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=600,
        )

        json_match = re.search(r'\{[\s\S]*\}', llm_response)
        if not json_match:
            return basic

        data = json.loads(json_match.group())

        return MentionAnalysis(
            brand_mentioned=data.get("brand_mentioned", basic.brand_mentioned),
            mention_position=data.get("mention_position", basic.mention_position),
            mention_context=basic.mention_context,
            sentiment=data.get("sentiment", basic.sentiment),
            sentiment_score=float(data.get("sentiment_score", basic.sentiment_score)),
            competitors_mentioned=data.get("competitors_mentioned", basic.competitors_mentioned),
            analysis_details={
                **basic.analysis_details,
                "analysis_mode": "llm_deep",
                "recommendation_strength": data.get("recommendation_strength", "none"),
                "narrative_role": data.get("narrative_role", "未出现"),
                "citation_type": data.get("citation_type", "未引用"),
                "key_phrases": data.get("key_phrases", []),
                "improvement_suggestions": data.get("improvement_suggestions", []),
            },
        )

    # ─────────── Rule-based helpers ───────────

    def _analyze_sentiment(self, text: str) -> tuple[str, float]:
        pos_count = sum(1 for kw in POSITIVE_KEYWORDS if kw in text)
        neg_count = sum(1 for kw in NEGATIVE_KEYWORDS if kw in text)
        total = pos_count + neg_count
        if total == 0:
            return "neutral", 0.0
        score = round((pos_count - neg_count) / total, 2)
        if score > 0.2:
            return "positive", score
        elif score < -0.2:
            return "negative", score
        return "neutral", score

    def _find_position(self, text: str) -> str:
        idx = text.find(self.brand_name)
        total = len(text)
        if total == 0:
            return "none"
        ratio = idx / total
        if ratio < 0.2:
            return "first"
        elif ratio < 0.5:
            return "early"
        elif ratio < 0.8:
            return "middle"
        else:
            return "late"

    def _extract_context(self, text: str, window: int = 200) -> str:
        idx = text.find(self.brand_name)
        start = max(0, idx - window)
        end = min(len(text), idx + len(self.brand_name) + window)
        return text[start:end]
