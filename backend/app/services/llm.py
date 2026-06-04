"""Unified LLM client using DeepSeek (OpenAI-compatible)."""

from openai import AsyncOpenAI
from app.config import get_settings

settings = get_settings()

_llm_client: AsyncOpenAI | None = None
_embed_client: AsyncOpenAI | None = None


def get_llm_client() -> AsyncOpenAI:
    global _llm_client
    if _llm_client is None:
        _llm_client = AsyncOpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )
    return _llm_client


def get_embed_client() -> AsyncOpenAI:
    """Alibaba DashScope embedding client (OpenAI-compatible)."""
    global _embed_client
    if _embed_client is None:
        _embed_client = AsyncOpenAI(
            api_key=settings.REDACTED_CREDENTIAL_NAME,
            base_url=settings.dashscope_base_url,
        )
    return _embed_client


async def chat_completion(
    messages: list[dict],
    model: str | None = None,
    temperature: float = 0.7,
    max_tokens: int = 2000,
) -> str:
    client = get_llm_client()
    response = await client.chat.completions.create(
        model=model or settings.deepseek_model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return response.choices[0].message.content or ""


async def chat_completion_stream(
    messages: list[dict],
    model: str | None = None,
    temperature: float = 0.7,
    max_tokens: int = 2000,
):
    """Streaming version of chat_completion — yields text chunks as they arrive."""
    client = get_llm_client()
    stream = await client.chat.completions.create(
        model=model or settings.deepseek_model,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        stream=True,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta if chunk.choices else None
        if delta and delta.content:
            yield delta.content


async def get_embedding(text: str) -> list[float]:
    client = get_embed_client()
    response = await client.embeddings.create(
        model=settings.embedding_model,
        input=text,
    )
    return response.data[0].embedding


async def get_embeddings_batch(texts: list[str]) -> list[list[float]]:
    client = get_embed_client()
    response = await client.embeddings.create(
        model=settings.embedding_model,
        input=texts,
    )
    return [d.embedding for d in response.data]
