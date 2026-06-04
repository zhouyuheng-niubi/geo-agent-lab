from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class EngineResponse:
    engine_type: str
    prompt: str
    response_text: str
    raw_response: dict | None = None
    error: str | None = None


class BaseEngineClient(ABC):
    """All AI engine clients must implement this interface."""

    @property
    @abstractmethod
    def engine_type(self) -> str:
        ...

    @abstractmethod
    async def query(self, prompt: str) -> EngineResponse:
        ...

    @abstractmethod
    async def health_check(self) -> bool:
        ...
