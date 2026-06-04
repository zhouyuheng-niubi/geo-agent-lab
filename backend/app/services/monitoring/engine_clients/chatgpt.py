from openai import AsyncOpenAI

from app.config import get_settings
from app.services.monitoring.engine_clients.base import BaseEngineClient, EngineResponse

settings = get_settings()


class ChatGPTClient(BaseEngineClient):
    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.REDACTED_CREDENTIAL_NAME)
        self.model = settings.openai_model

    @property
    def engine_type(self) -> str:
        return "chatgpt"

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
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": "ping"}],
                max_tokens=5,
            )
            return True
        except Exception:
            return False
