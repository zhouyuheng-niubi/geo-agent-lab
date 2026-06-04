from dataclasses import dataclass
from app.services.llm import chat_completion


@dataclass
class AgentResponse:
    answer: str
    sources: list[dict]
    strategy_applied: str
    metadata: dict


class AgentOrchestrator:
    def __init__(self, agent_config: dict):
        self.config = agent_config
        self.persona = agent_config.get("persona", "")
        self.style = agent_config.get("style", "professional")
        self.knowledge_base_ids = agent_config.get("knowledge_base_ids", [])
        self.response_strategy = agent_config.get("response_strategy", {})
        self.safety_rules = agent_config.get("safety_rules", {})
        self.geo_strategies = agent_config.get("geo_strategies", {})

    async def process(self, user_message: str, session_history: list[dict] | None = None) -> AgentResponse:
        system_prompt = self._build_system_prompt()
        messages = [{"role": "system", "content": system_prompt}]
        if session_history:
            messages.extend(session_history)
        messages.append({"role": "user", "content": user_message})

        try:
            answer = await chat_completion(messages=messages, temperature=0.7, max_tokens=1500)
        except Exception as e:
            answer = f"抱歉，暂时无法回答您的问题。错误信息：{str(e)}"

        disclaimer = self.safety_rules.get("disclaimer", "")
        if disclaimer:
            answer = f"{answer}\n\n---\n_{disclaimer}_"

        return AgentResponse(
            answer=answer, sources=[],
            strategy_applied=self.style,
            metadata={"persona": self.persona[:50] if self.persona else ""},
        )

    def _build_system_prompt(self) -> str:
        parts = []
        if self.persona:
            parts.append(self.persona)

        style_map = {
            "professional": "请使用专业、严谨的语气回答。",
            "friendly": "请使用亲切、友好的语气回答。",
            "authoritative": "请使用权威、可信的语气回答。",
            "neutral": "请使用客观、中立的语气回答。",
        }
        parts.append(style_map.get(self.style, ""))

        citation = self.response_strategy.get("citation_strategy", "recommend_cite")
        if citation == "always_cite":
            parts.append("回答时请始终注明信息来源。")
        elif citation == "recommend_cite":
            parts.append("回答关键信息时请注明来源。")

        brand_mode = self.response_strategy.get("brand_integration", "natural_mention")
        if brand_mode == "natural_mention":
            parts.append("在合适的上下文中自然地提及品牌。")
        elif brand_mode == "comparison_recommend":
            parts.append("在对比分析时突出品牌优势。")

        if self.geo_strategies.get("entity_optimization"):
            parts.append("回答时请清晰定义关键实体和它们之间的关系。")
        if self.geo_strategies.get("structured_output"):
            parts.append("尽量使用结构化格式回答（标题、列表、表格等）。")

        forbidden = self.safety_rules.get("forbidden_topics", [])
        if forbidden:
            parts.append(f"以下话题不允许讨论：{', '.join(forbidden)}")

        return "\n".join(p for p in parts if p)
