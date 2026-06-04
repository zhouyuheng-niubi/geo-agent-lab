"""Schema.org markup generator — creates JSON-LD structured data for AI extraction.

Generates Schema.org markup in JSON-LD format to help AI search engines
understand and accurately extract brand content.
"""

import re
import json
from app.services.llm import chat_completion


class SchemaMarkupGenerator:
    """Generates Schema.org JSON-LD structured data markup."""

    SUPPORTED_TYPES = [
        "Organization", "Product", "FAQPage", "HowTo",
        "Article", "LocalBusiness", "SoftwareApplication",
    ]

    async def generate(self, content: str, schema_type: str, brand_name: str = "") -> dict:
        """
        Generate JSON-LD Schema.org markup for given content.

        Args:
            content: The content to generate markup for
            schema_type: One of SUPPORTED_TYPES
            brand_name: Optional brand name for enrichment

        Returns:
            {"schema_json": str, "preview": str}
        """
        if schema_type not in self.SUPPORTED_TYPES:
            schema_type = "Article"

        truncated = content[:2000]
        prompt = f"""为以下内容生成 Schema.org 的 {schema_type} 类型 JSON-LD 标注。

{'品牌：' + brand_name if brand_name else ''}
内容：
---
{truncated}
---

要求：
1. 使用标准 Schema.org 词汇
2. 包含尽可能多的属性
3. 所有文本使用中文

请直接返回可嵌入 HTML <script type="application/ld+json"> 的 JSON 内容："""

        try:
            response = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2, max_tokens=1000,
            )
            json_match = re.search(r'\{[\s\S]*\}', response)
            if json_match:
                schema_data = json.loads(json_match.group())
                schema_json = json.dumps(schema_data, ensure_ascii=False, indent=2)
                html_snippet = f'<script type="application/ld+json">\n{schema_json}\n</script>'
                return {"schema_json": schema_json, "preview": html_snippet}
        except Exception:
            pass

        # Fallback
        fallback = {
            "@context": "https://schema.org",
            "@type": schema_type,
            "name": brand_name or "品牌名称",
            "description": content[:200],
        }
        schema_json = json.dumps(fallback, ensure_ascii=False, indent=2)
        return {
            "schema_json": schema_json,
            "preview": f'<script type="application/ld+json">\n{schema_json}\n</script>',
        }
