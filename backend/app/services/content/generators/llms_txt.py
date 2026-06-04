"""llms.txt generator — creates AI-crawl-friendly index files for brand websites.

The llms.txt standard provides a structured, markdown-formatted file at the root
of a domain, helping AI models quickly identify and process core content.
"""

import re
import json
from app.services.llm import chat_completion


class LlmsTxtGenerator:
    """Generates llms.txt and llms-full.txt files for brand websites."""

    async def generate(self, brand_name: str, description: str, pages: list[dict] | None = None) -> dict:
        """
        Generate llms.txt content based on brand info and page structure.

        Args:
            brand_name: The brand/company name
            description: Brief description of the brand
            pages: Optional list of {"url": str, "title": str, "summary": str}

        Returns:
            {"llms_txt": str, "llms_full_txt": str}
        """
        pages_str = ""
        if pages:
            for p in pages[:20]:
                pages_str += f"- [{p.get('title', '')}]({p.get('url', '')}): {p.get('summary', '')}\n"

        prompt = f"""为品牌「{brand_name}」生成 llms.txt 和 llms-full.txt 文件内容。

品牌描述：{description}

{'已知页面：' + pages_str if pages_str else '请根据品牌描述推测核心页面结构。'}

llms.txt 规范：
- Markdown 格式
- 放在网站根目录
- 包含：# 标题、> 一句话描述、## 核心页面链接

请生成两个文件内容，以 JSON 格式返回：
{{
  "llms_txt": "精简版内容（概要+核心链接）",
  "llms_full_txt": "完整版内容（包含各页面详细描述和关键词）"
}}"""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3, max_tokens=2000,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                data = json.loads(json_match.group())
                return {
                    "llms_txt": data.get("llms_txt", ""),
                    "llms_full_txt": data.get("llms_full_txt", ""),
                }
        except Exception:
            pass

        # Fallback
        return {
            "llms_txt": f"# {brand_name}\n\n> {description}\n\n## 核心页面\n\n请补充核心页面链接。\n",
            "llms_full_txt": f"# {brand_name}\n\n> {description}\n\n## 详细页面\n\n请补充详细页面内容。\n",
        }
