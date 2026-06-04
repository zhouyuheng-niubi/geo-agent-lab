"""GEO-VRAG Analysis Engine — simulates how AI search engines find and cite brand content.

Inspired by VimRAG's DAG reasoning architecture (Alibaba NLP), this engine models
the search→understand→cite pipeline of AI engines, enabling users to preview how
their brand content performs in AI-generated answers.
"""

import json
import re
from dataclasses import dataclass, field
from typing import AsyncIterator

from app.services.llm import chat_completion


@dataclass
class DAGNode:
    """A node in the AI reasoning DAG."""
    id: str
    node_type: str  # root, search, answer
    label: str
    query: str | None = None
    brand_found: bool = False
    rank: int = 0
    summary: str = ""
    parent_ids: list[str] = field(default_factory=list)


@dataclass
class SimulationResult:
    """Final result of an AI search simulation."""
    nodes: list[DAGNode]
    rag_friendliness_score: int
    brand_discovered: bool
    discovery_step: int
    best_rank: int
    suggestions: list[str]


class GeoVRAGEngine:
    """
    Simulates AI engine reasoning over brand content using a DAG-based approach.

    Architecture inspired by VimRAG:
    1. root → Initial user query
    2. search_node_1 → First retrieval pass (broad)
    3. search_node_2 → Focused retrieval (brand-specific)
    4. answer → AI synthesizes and (maybe) cites brand

    Each step uses LLM to simulate real AI engine behavior.
    """

    def __init__(self, brand_name: str, competitors: list[str] | None = None):
        self.brand_name = brand_name
        self.competitors = competitors or []

    async def simulate(
        self, prompt: str, knowledge_context: str = ""
    ) -> AsyncIterator[dict]:
        """
        Run a multi-step AI search simulation with SSE-compatible event streaming.

        Yields events:
        - {"event": "node", "data": DAGNode}
        - {"event": "thinking", "data": str}
        - {"event": "result", "data": SimulationResult}
        """
        nodes: list[DAGNode] = []

        # Step 1: Root node
        root = DAGNode(id="root", node_type="root", label="用户提问", query=prompt)
        nodes.append(root)
        yield {"event": "node", "data": _node_to_dict(root)}

        # Step 2: Broad search simulation
        yield {"event": "thinking", "data": "正在模拟 AI 引擎的首轮检索..."}
        search1 = await self._simulate_search_step(
            step_id="search-1",
            label="行业信息检索",
            query=prompt,
            parent_ids=["root"],
            knowledge_context=knowledge_context,
        )
        nodes.append(search1)
        yield {"event": "node", "data": _node_to_dict(search1)}

        # Step 3: Brand-specific search simulation
        yield {"event": "thinking", "data": f"正在模拟 AI 引擎如何检索「{self.brand_name}」..."}
        brand_query = f"{self.brand_name} {prompt}"
        search2 = await self._simulate_search_step(
            step_id="search-2",
            label="品牌对比分析",
            query=brand_query,
            parent_ids=["root", "search-1"],
            knowledge_context=knowledge_context,
        )
        nodes.append(search2)
        yield {"event": "node", "data": _node_to_dict(search2)}

        # Step 4: Answer synthesis
        yield {"event": "thinking", "data": "AI 正在综合信息生成最终回答..."}
        answer_node = await self._simulate_answer(
            prompt=prompt,
            search_nodes=[search1, search2],
        )
        nodes.append(answer_node)
        yield {"event": "node", "data": _node_to_dict(answer_node)}

        # Compute final result
        result = self._compute_result(nodes)
        yield {"event": "result", "data": _result_to_dict(result)}

    async def _simulate_search_step(
        self, step_id: str, label: str, query: str,
        parent_ids: list[str], knowledge_context: str
    ) -> DAGNode:
        """Simulate one search step using LLM."""
        prompt = f"""你正在模拟一个 AI 搜索引擎处理以下检索请求的过程。

检索 Query：{query}
目标品牌：{self.brand_name}
竞品列表：{', '.join(self.competitors) if self.competitors else '无'}
{f'品牌知识库摘要：{knowledge_context[:500]}' if knowledge_context else ''}

请模拟搜索结果分析，返回 JSON 格式：
{{"brand_found": true/false, "rank": 1-10的排名(未找到为0), "summary": "1-2句话描述检索结果中品牌的表现"}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5, max_tokens=200,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return DAGNode(
                    id=step_id, node_type="search", label=label, query=query,
                    brand_found=data.get("brand_found", False),
                    rank=data.get("rank", 0),
                    summary=data.get("summary", "检索完成"),
                    parent_ids=parent_ids,
                )
        except Exception:
            pass

        return DAGNode(
            id=step_id, node_type="search", label=label, query=query,
            brand_found=False, rank=0, summary="检索完成（LLM 回退）",
            parent_ids=parent_ids,
        )

    async def _simulate_answer(self, prompt: str, search_nodes: list[DAGNode]) -> DAGNode:
        """Simulate the final answer generation step."""
        summaries = "\n".join(f"- {n.label}: {n.summary}" for n in search_nodes)
        answer_prompt = f"""基于以下检索结果，模拟 AI 搜索引擎生成最终回答：

用户问题：{prompt}
品牌：{self.brand_name}
检索发现：
{summaries}

请生成一句话总结 AI 的最终回答中「{self.brand_name}」的表现（是否被推荐、排在第几位、以什么角色出现）。"""

        try:
            summary = await chat_completion(
                messages=[{"role": "user", "content": answer_prompt}],
                temperature=0.5, max_tokens=150,
            )
        except Exception:
            summary = "AI 生成了回答（模拟完成）"

        return DAGNode(
            id="answer", node_type="answer", label="生成最终回答",
            summary=summary.strip(),
            parent_ids=[n.id for n in search_nodes],
        )

    def _compute_result(self, nodes: list[DAGNode]) -> SimulationResult:
        """Compute overall simulation metrics."""
        brand_nodes = [n for n in nodes if n.brand_found]
        brand_discovered = len(brand_nodes) > 0

        if brand_discovered:
            discovery_step = next(i + 1 for i, n in enumerate(nodes) if n.brand_found)
            best_rank = min(n.rank for n in brand_nodes if n.rank > 0) if any(n.rank > 0 for n in brand_nodes) else 0
        else:
            discovery_step = 0
            best_rank = 0

        # Score calculation
        score = 30  # base score
        if brand_discovered:
            score += 30
            if discovery_step <= 2:
                score += 15
            if best_rank <= 3:
                score += 15
            else:
                score += max(0, 15 - (best_rank - 3) * 3)

        # Generate suggestions
        suggestions = []
        if not brand_discovered:
            suggestions.append("品牌未被 AI 发现，建议优化 SEO 基础和内容权威度")
            suggestions.append("创建 llms.txt 文件提升 AI 爬虫可发现性")
        if best_rank > 3:
            suggestions.append("品牌排名靠后，建议增加结构化 FAQ 和对比数据")
        if discovery_step > 2:
            suggestions.append("品牌在较晚步骤才被发现，建议强化关键词覆盖")
        suggestions.append("添加 Schema.org 标注提升 AI 提取效率")
        suggestions.append("在内容首段前 150 字给出直接答案")

        return SimulationResult(
            nodes=nodes,
            rag_friendliness_score=min(100, score),
            brand_discovered=brand_discovered,
            discovery_step=discovery_step,
            best_rank=best_rank,
            suggestions=suggestions[:5],
        )


def _node_to_dict(node: DAGNode) -> dict:
    return {
        "id": node.id, "type": node.node_type, "label": node.label,
        "query": node.query, "brand_found": node.brand_found,
        "rank": node.rank, "summary": node.summary,
        "parent_ids": node.parent_ids,
    }


def _result_to_dict(result: SimulationResult) -> dict:
    return {
        "rag_friendliness_score": result.rag_friendliness_score,
        "brand_discovered": result.brand_discovered,
        "discovery_step": result.discovery_step,
        "best_rank": result.best_rank,
        "suggestions": result.suggestions,
    }
