"""Doubao (ByteDance) engine client for GEO monitoring."""

from openai import AsyncOpenAI

from app.config import get_settings
from app.services.monitoring.engine_clients.base import BaseEngineClient, EngineResponse

settings = get_settings()


class DouBaoClient(BaseEngineClient):
    """Uses ByteDance Doubao (豆包) for AI search monitoring (Chinese market)."""

    def __init__(self):
        self.client = AsyncOpenAI(
            api_key=settings.doubao_api_key,
            base_url="https://ark.cn-beijing.volces.com/api/v3",
        )
        self.model = settings.doubao_model

    @property
    def engine_type(self) -> str:
        return "doubao"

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
