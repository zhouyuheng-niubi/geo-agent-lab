"""Perplexity engine client for GEO monitoring."""

from openai import AsyncOpenAI

from app.config import get_settings
from app.services.monitoring.engine_clients.base import BaseEngineClient, EngineResponse

settings = get_settings()


class PerplexityClient(BaseEngineClient):
    """Uses Perplexity AI for AI search monitoring (search-augmented LLM)."""

    def __init__(self):
        self.client = AsyncOpenAI(
            api_key=settings.perplexity_api_key,
            base_url="https://api.perplexity.ai",
        )
        self.model = settings.perplexity_model

    @property
    def engine_type(self) -> str:
        return "perplexity"

    async def query(self, prompt: str) -> EngineResponse:
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
            )
            return EngineResponse(
                engine_type=self.engine_type,
                prompt=prompt,
                response_text=response.choices[0].message.content or "",
                raw_response=response.model_dump(),
            )
        except Exception as e:
            return EngineResponse(
                engine_type=self.engine_type,
                prompt=prompt,
                response_text="",
                error=str(e),
            )

    async def health_check(self) -> bool:
        try:
            await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": "ping"}],
                max_tokens=5,
            )
            return True
        except Exception:
            return False
