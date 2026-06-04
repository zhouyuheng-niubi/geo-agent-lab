from app.services.llm import chat_completion
from app.services.monitoring.engine_clients.base import BaseEngineClient, EngineResponse


class DeepSeekClient(BaseEngineClient):
    """Uses DeepSeek as an AI engine to simulate monitoring queries."""

    @property
    def engine_type(self) -> str:
        return "deepseek"

    async def query(self, prompt: str) -> EngineResponse:
        try:
            response_text = await chat_completion(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=1500,
            )
            return EngineResponse(
                engine_type=self.engine_type,
                prompt=prompt,
                response_text=response_text,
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
            await chat_completion(messages=[{"role": "user", "content": "ping"}], max_tokens=5)
            return True
        except Exception:
            return False
