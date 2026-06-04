import re
import json
from dataclasses import dataclass
from app.services.llm import chat_completion


@dataclass
class ContentScore:
    completeness: float
    richness: float
    freshness: float
    authority: float
    ai_readability: float
    compatibility: float
    overall: float
    suggestions: list[str]


class ContentAnalyzer:
    """Analyzes content across 6 GEO dimensions using LLM."""

    async def analyze(self, content: str, url: str | None = None) -> ContentScore:
        try:
            return await self._llm_analyze(content, url)
        except Exception:
            return self._rule_based_analyze(content, url)

    async def _llm_analyze(self, content: str, url: str | None) -> ContentScore:
        truncated = content[:3000]
        prompt = f"""请作为 GEO (Generative Engine Optimization) 专家，从以下 6 个维度分析这段内容的 AI 搜索引擎友好度，每个维度给出 0-100 的评分和改进建议。

6 个评分维度：
1. completeness（完整性）：话题覆盖的深度和广度
2. richness（丰富度）：数据、引用、示例的丰富程度
3. freshness（时效性）：内容是否包含最新信息
4. authority（权威性）：专家背景、权威来源引用
5. ai_readability（AI 可读性）：结构化程度、是否易于 AI 提取
6. compatibility（兼容性）：Schema 标注、技术兼容性

请严格以 JSON 格式返回，不要添加其他内容：
{{"completeness": 分数, "richness": 分数, "freshness": 分数, "authority": 分数, "ai_readability": 分数, "compatibility": 分数, "suggestions": ["建议1", "建议2", ...]}}

待分析内容：
{truncated}"""

        response = await chat_completion(messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=800)
        json_match = re.search(r'\{[\s\S]*\}', response)
        if not json_match:
            raise ValueError("No JSON in response")

        data = json.loads(json_match.group())
        scores = {k: min(100, max(0, float(data.get(k, 50)))) for k in
                  ["completeness", "richness", "freshness", "authority", "ai_readability", "compatibility"]}
        overall = sum(scores.values()) / 6
        suggestions = data.get("suggestions", [])
        return ContentScore(**scores, overall=round(overall, 1), suggestions=suggestions)

    def _rule_based_analyze(self, content: str, url: str | None) -> ContentScore:
        length = len(content)
        citations = len(re.findall(r'\[\d+\]|according to|根据|引用|来源', content, re.IGNORECASE))
        stats = len(re.findall(r'\d+%|\d+\.\d+|¥\d+|\$\d+', content))
        headings = len(re.findall(r'^#{1,4}\s|<h[1-4]', content, re.MULTILINE))

        completeness = min(95, 30 + length / 50)
        richness = min(95, 20 + citations * 10 + stats * 5)
        freshness = 60.0 if any(y in content for y in ["2026", "2025", "最新"]) else 35.0
        authority = min(90, 20 + citations * 15)
        ai_readability = min(90, 30 + headings * 10 + (10 if length < 3000 else 0))
        compatibility = 25.0 if url else 15.0

        overall = (completeness * 0.2 + richness * 0.2 + freshness * 0.1
                   + authority * 0.2 + ai_readability * 0.2 + compatibility * 0.1)

        suggestions = []
        if richness < 60:
            suggestions.append("增加更多数据引用和统计数据")
        if authority < 60:
            suggestions.append("添加专家背书和权威来源引用")
        if ai_readability < 60:
            suggestions.append("优化标题层级结构，增加可提取的摘要段落")
        if compatibility < 60:
            suggestions.append("添加 Schema.org 标注并创建 llms.txt 文件")

        return ContentScore(
            completeness=round(completeness, 1), richness=round(richness, 1),
            freshness=round(freshness, 1), authority=round(authority, 1),
            ai_readability=round(ai_readability, 1), compatibility=round(compatibility, 1),
            overall=round(overall, 1), suggestions=suggestions,
        )
