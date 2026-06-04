"""FAQ Generator — automatically creates AI-optimized FAQ content from knowledge base.

Generates question-answer pairs that match how users query AI search engines,
maximizing the chance of brand content being cited in AI-generated answers.
"""

import re
import json
from app.services.llm import chat_completion


class FAQGenerator:
    """Generates SEO/GEO-optimized FAQ content from knowledge base or topic description."""

    async def generate(self, context: str, brand_name: str = "", count: int = 5, industry: str = "") -> list[dict]:
        """
        Generate FAQ question-answer pairs optimized for AI search citation.

        Args:
            context: Knowledge base content or topic description
            brand_name: Brand name to incorporate
            count: Number of FAQs to generate (default 5)
            industry: Industry context for relevance

        Returns:
            List of {"question": str, "answer": str}
        """
        truncated = context[:3000]
        prompt = f"""你是 GEO（生成式引擎优化）专家。请基于以下内容为品牌「{brand_name or '该品牌'}」生成 {count} 个高质量的 FAQ 问答对。

{'行业：' + industry if industry else ''}
内容摘要：
---
{truncated}
---

FAQ 生成规则（GEO 最佳实践）：
1. 问题应模拟真实用户向 AI 搜索引擎提问的方式（自然语言）
2. 答案应在前 40-60 字内给出直接回答，然后展开说明
3. 答案应包含品牌名称、关键数据或差异化优势
4. 问题覆盖：产品功能、对比选型、使用场景、价格、技术特点
5. 优先覆盖"推荐类"和"对比类"问句（这类问题 AI 最常生成引用）

请以 JSON 格式返回：
[
  {{"question": "问题1", "answer": "答案1"}},
  {{"question": "问题2", "answer": "答案2"}}
]"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5, max_tokens=2000,
            )
            json_match = re.search(r'\[[\s\S]*\]', response)
            if json_match:
                faqs = json.loads(json_match.group())
                return [{"question": f.get("question", ""), "answer": f.get("answer", "")} for f in faqs[:count]]
        except Exception:
            pass

        return [{"question": f"关于 {brand_name} 的常见问题 {i+1}", "answer": "请补充答案内容。"} for i in range(count)]
