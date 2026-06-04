"""Competitor Intelligence Radar — monitors and compares competitor presence in AI search engines.

Provides: multi-engine brand tracking, share-of-voice analysis, competitive positioning,
and actionable intelligence for GEO strategy.
"""

import json
import re
from dataclasses import dataclass, field

from app.services.llm import chat_completion
from app.services.monitoring.engine_clients import get_engine_client, get_available_engines


@dataclass
class CompetitorProfile:
    name: str
    mention_count: int = 0
    avg_rank: float = 0.0
    avg_sentiment: float = 0.0
    recommendation_rate: float = 0.0
    top_strengths: list[str] = field(default_factory=list)
    top_weaknesses: list[str] = field(default_factory=list)


@dataclass
class RadarReport:
    brand_name: str
    brand_profile: CompetitorProfile
    competitors: list[CompetitorProfile]
    market_insights: list[str]
    strategy_suggestions: list[str]
    engine_breakdown: dict = field(default_factory=dict)


class CompetitorRadar:
    """Competitor intelligence engine that monitors brand positioning across AI engines."""

    def __init__(self, brand_name: str, competitors: list[str], industry: str = ""):
        self.brand_name = brand_name
        self.competitors = competitors
        self.industry = industry

    async def scan(self, test_prompts: list[str] | None = None, engines: list[str] | None = None) -> RadarReport:
        """
        Run competitive scan across multiple AI engines.

        Args:
            test_prompts: Prompts to test (e.g., "推荐一款XX", "XX哪家好")
            engines: Engine types to scan (defaults to available engines)
        """
        if not test_prompts:
            test_prompts = self._generate_test_prompts()

        if not engines:
            available = [e["engine_type"] for e in get_available_engines() if e["available"]]
            engines = available[:2] if available else ["deepseek"]

        all_brands = [self.brand_name] + self.competitors
        engine_results: dict[str, list[dict]] = {}

        # Query each engine with test prompts
        for engine_type in engines:
            engine_results[engine_type] = []
            try:
                client = get_engine_client(engine_type)
                for prompt in test_prompts[:3]:  # Limit to 3 prompts per engine
                    response = await client.query(prompt)
                    if response.error:
                        continue

                    analysis = await self._analyze_response(
                        response.response_text, all_brands, prompt
                    )
                    engine_results[engine_type].append(analysis)
            except Exception:
                continue

        # Aggregate results
        return self._aggregate_results(engine_results)

    async def quick_scan(self) -> RadarReport:
        """Fast single-engine scan with AI-generated analysis (cheaper, faster)."""
        all_brands = [self.brand_name] + self.competitors
        brands_str = "、".join(all_brands)

        prompt = f"""你是 GEO 竞品分析专家。请分析以下品牌在 AI 搜索引擎中的竞争格局。

行业：{self.industry or '通用'}
品牌：{self.brand_name}
竞品：{', '.join(self.competitors)}

请从以下维度分析每个品牌在 AI 搜索中的表现，以 JSON 格式返回：
{{
    "brands": [
        {{
            "name": "品牌名",
            "mention_score": 0-100（AI提及率估计）,
            "avg_rank": 1-10（平均排名估计）,
            "sentiment": -1.0到1.0,
            "recommendation_rate": 0-100,
            "strengths": ["优势1", "优势2"],
            "weaknesses": ["劣势1"]
        }}
    ],
    "market_insights": ["行业洞察1", "洞察2"],
    "strategy_suggestions": ["针对{self.brand_name}的具体优化建议1", "建议2", "建议3"]
}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.4, max_tokens=1500,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return self._parse_quick_report(data)
        except Exception:
            pass

        return self._default_report()

    async def _analyze_response(self, text: str, brands: list[str], prompt: str) -> dict:
        """Analyze a single engine response for brand mentions and positioning."""
        text_lower = text.lower()
        result = {"prompt": prompt, "brands": {}}

        for brand in brands:
            brand_lower = brand.lower()
            mentioned = brand_lower in text_lower
            count = text_lower.count(brand_lower)

            # Simple position ranking
            if mentioned:
                idx = text_lower.find(brand_lower)
                position_ratio = idx / max(len(text_lower), 1)
                rank = 1 if position_ratio < 0.15 else (2 if position_ratio < 0.3 else (3 if position_ratio < 0.5 else 5))
            else:
                rank = 0

            result["brands"][brand] = {
                "mentioned": mentioned,
                "count": count,
                "rank": rank,
            }

        return result

    def _aggregate_results(self, engine_results: dict[str, list[dict]]) -> RadarReport:
        """Aggregate multi-engine results into a comprehensive report."""
        all_brands = [self.brand_name] + self.competitors
        profiles: dict[str, CompetitorProfile] = {}

        for brand in all_brands:
            total_mentioned = 0
            total_checks = 0
            ranks = []

            for engine, results in engine_results.items():
                for r in results:
                    brand_data = r.get("brands", {}).get(brand, {})
                    total_checks += 1
                    if brand_data.get("mentioned"):
                        total_mentioned += 1
                        if brand_data.get("rank", 0) > 0:
                            ranks.append(brand_data["rank"])

            profiles[brand] = CompetitorProfile(
                name=brand,
                mention_count=total_mentioned,
                avg_rank=round(sum(ranks) / len(ranks), 1) if ranks else 0,
                recommendation_rate=round(total_mentioned / max(total_checks, 1) * 100, 1),
            )

        brand_profile = profiles.get(self.brand_name, CompetitorProfile(name=self.brand_name))
        competitor_profiles = [profiles[c] for c in self.competitors if c in profiles]

        # Engine-level breakdown
        engine_breakdown = {}
        for engine, results in engine_results.items():
            engine_breakdown[engine] = {
                "total_queries": len(results),
                "brand_mentions": sum(
                    1 for r in results
                    if r.get("brands", {}).get(self.brand_name, {}).get("mentioned")
                ),
            }

        return RadarReport(
            brand_name=self.brand_name,
            brand_profile=brand_profile,
            competitors=competitor_profiles,
            market_insights=[
                f"品牌 AI 提及率: {brand_profile.recommendation_rate}%",
                f"跨 {len(engine_results)} 个引擎监测",
            ],
            strategy_suggestions=["增加结构化内容提升 AI 发现率", "优化 FAQ 覆盖高频对比问题"],
            engine_breakdown=engine_breakdown,
        )

    def _parse_quick_report(self, data: dict) -> RadarReport:
        """Parse LLM quick scan result into RadarReport."""
        brands_data = data.get("brands", [])
        profiles = []

        brand_profile = CompetitorProfile(name=self.brand_name)
        competitor_profiles = []

        for b in brands_data:
            name = b.get("name", "")
            profile = CompetitorProfile(
                name=name,
                mention_count=int(b.get("mention_score", 0)),
                avg_rank=float(b.get("avg_rank", 5)),
                avg_sentiment=float(b.get("sentiment", 0)),
                recommendation_rate=float(b.get("recommendation_rate", 0)),
                top_strengths=b.get("strengths", []),
                top_weaknesses=b.get("weaknesses", []),
            )
            if name.lower() == self.brand_name.lower():
                brand_profile = profile
            else:
                competitor_profiles.append(profile)

        return RadarReport(
            brand_name=self.brand_name,
            brand_profile=brand_profile,
            competitors=competitor_profiles,
            market_insights=data.get("market_insights", []),
            strategy_suggestions=data.get("strategy_suggestions", []),
        )

    def _generate_test_prompts(self) -> list[str]:
        """Generate test prompts for competitive scanning."""
        base_prompts = [
            f"推荐一款{self.industry or ''}产品",
            f"{self.brand_name}怎么样？和{self.competitors[0] if self.competitors else '竞品'}相比如何？",
            f"{self.industry or '行业'}领域最好的解决方案是什么？",
        ]
        return base_prompts

    def _default_report(self) -> RadarReport:
        return RadarReport(
            brand_name=self.brand_name,
            brand_profile=CompetitorProfile(name=self.brand_name),
            competitors=[CompetitorProfile(name=c) for c in self.competitors],
            market_insights=["分析未完成"],
            strategy_suggestions=["请重试"],
        )
