import json
import re
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.content import ContentAnalyzeRequest, FaqGenerateRequest, SchemaGenerateRequest, LlmsTxtRequest
from app.services.content.analyzer import ContentAnalyzer
from app.services.llm import chat_completion

router = APIRouter()


@router.post("/analyze")
async def analyze_content(data: ContentAnalyzeRequest):
    analyzer = ContentAnalyzer()
    score = await analyzer.analyze(data.content, data.url)
    return {
        "completeness": score.completeness, "richness": score.richness,
        "freshness": score.freshness, "authority": score.authority,
        "ai_readability": score.ai_readability, "compatibility": score.compatibility,
        "overall": score.overall, "suggestions": score.suggestions,
    }


@router.post("/optimize")
async def optimize_content(data: ContentAnalyzeRequest):
    analyzer = ContentAnalyzer()
    score = await analyzer.analyze(data.content, data.url)

    prompt = (
        "你是一位GEO（生成式引擎优化）专家。请优化以下内容，使其更容易被AI搜索引擎（如ChatGPT、Perplexity、Kimi等）引用和推荐。\n\n"
        "优化要求：\n"
        "1. 增加结构化信息（使用标题、列表、关键数据）\n"
        "2. 加入权威性表述（引用数据、研究、行业标准）\n"
        "3. 提高实体清晰度（明确产品名称、品牌、特性）\n"
        "4. 优化AI可读性（简洁段落、清晰逻辑）\n"
        "5. 添加FAQ式内容帮助AI问答匹配\n\n"
        f"当前内容质量评分：{score.overall}/100\n"
        f"改进建议：{'; '.join(score.suggestions)}\n\n"
        f"原始内容：\n{data.content[:3000]}\n\n"
        "请返回优化后的完整内容，不要添加额外说明。"
    )

    try:
        optimized = await chat_completion(
            messages=[{"role": "user", "content": prompt}],
            temperature=0.5, max_tokens=3000,
        )
    except Exception:
        optimized = data.content

    changes = list(score.suggestions)
    if optimized != data.content:
        changes.insert(0, "内容已通过AI优化以提升GEO表现")

    return {
        "optimized": optimized,
        "score": {
            "completeness": score.completeness, "richness": score.richness,
            "freshness": score.freshness, "authority": score.authority,
            "ai_readability": score.ai_readability, "compatibility": score.compatibility,
            "overall": score.overall,
        },
        "changes": changes,
    }


@router.post("/generate/faq")
async def generate_faq(data: FaqGenerateRequest, db: AsyncSession = Depends(get_db)):
    prompt = f"""请基于以下主题，生成 {data.count} 个常见问题及回答（FAQ）。
要求：问题贴近用户在 AI 搜索引擎中可能提问的方式，回答简洁准确、包含关键数据、结构化便于 AI 引擎提取。
请以 JSON 数组格式返回：[{{"question": "问题", "answer": "回答"}}]
主题/知识库ID：{data.kb_id}"""
    try:
        response = await chat_completion(messages=[{"role": "user", "content": prompt}], temperature=0.7, max_tokens=2000)
        json_match = re.search(r'\[[\s\S]*\]', response)
        if json_match:
            faqs = json.loads(json_match.group())
            return {"faqs": faqs[:data.count]}
    except Exception:
        pass
    return {"faqs": [{"question": "暂无法生成", "answer": "请检查 LLM 配置"}]}


@router.post("/generate/schema")
async def generate_schema_markup(data: SchemaGenerateRequest):
    prompt = f"""请为以下内容生成 Schema.org JSON-LD 结构化数据标注。
Schema 类型：{data.schema_type}
内容：{data.content[:2000]}
请直接返回合法的 JSON-LD 代码，不要添加其他说明。"""
    try:
        response = await chat_completion(messages=[{"role": "user", "content": prompt}], temperature=0.3, max_tokens=1000)
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            schema = json.loads(json_match.group())
            return {"schema": json.dumps(schema, indent=2, ensure_ascii=False)}
    except Exception:
        pass
    return {"schema": json.dumps({"@context": "https://schema.org", "@type": data.schema_type}, indent=2)}


@router.post("/generate/llms-txt")
async def generate_llms_txt(data: LlmsTxtRequest, db: AsyncSession = Depends(get_db)):
    prompt = f"""请为项目 ID "{data.project_id}" 生成一份 llms.txt 文件内容。
llms.txt 是专为 LLM 爬虫设计的文件，用于向 AI 搜索引擎描述网站的核心信息。
格式要求：使用 Markdown 格式，包含品牌名称、简介、核心产品/服务、联系方式，内容简洁结构清晰。
请直接返回 llms.txt 的内容。"""
    try:
        content = await chat_completion(messages=[{"role": "user", "content": prompt}], temperature=0.5, max_tokens=1000)
        return {"content": content}
    except Exception as e:
        return {"content": f"# 生成失败\n\n错误：{str(e)}"}
