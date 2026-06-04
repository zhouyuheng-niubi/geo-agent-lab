"""Engine client registry — dynamically resolves engine type to client class."""

from app.services.monitoring.engine_clients.base import BaseEngineClient
from app.services.monitoring.engine_clients.deepseek import DeepSeekClient
from app.services.monitoring.engine_clients.chatgpt import ChatGPTClient
from app.services.monitoring.engine_clients.gemini import GeminiClient
from app.services.monitoring.engine_clients.kimi import KimiClient
from app.services.monitoring.engine_clients.doubao import DouBaoClient
from app.services.monitoring.engine_clients.perplexity import PerplexityClient
from app.config import get_settings

settings = get_settings()

# Mapping of engine type string → client class
ENGINE_REGISTRY: dict[str, type[BaseEngineClient]] = {
    "deepseek": DeepSeekClient,
    "chatgpt": ChatGPTClient,
    "gemini": GeminiClient,
    "kimi": KimiClient,
    "doubao": DouBaoClient,
    "perplexity": PerplexityClient,
}

# Mapping of engine type → required API key config attribute
ENGINE_API_KEY_MAP: dict[str, str] = {
    "deepseek": "deepseek_api_key",
    "chatgpt": "REDACTED_CREDENTIAL_NAME",
    "gemini": "REDACTED_CREDENTIAL_NAME",
    "kimi": "kimi_api_key",
    "doubao": "doubao_api_key",
    "perplexity": "perplexity_api_key",
}

# Human-readable engine names (Chinese)
ENGINE_DISPLAY_NAMES: dict[str, str] = {
    "deepseek": "DeepSeek",
    "chatgpt": "ChatGPT",
    "gemini": "Google Gemini",
    "kimi": "Kimi（月之暗面）",
    "doubao": "豆包（字节跳动）",
    "perplexity": "Perplexity",
}


def get_engine_client(engine_type: str) -> BaseEngineClient:
    """Get an engine client instance by engine type string."""
    cls = ENGINE_REGISTRY.get(engine_type)
    if cls is None:
        raise ValueError(f"Unknown engine type: {engine_type}. Available: {list(ENGINE_REGISTRY.keys())}")
    return cls()


def get_available_engines() -> list[dict]:
    """Return list of all engines with their availability status (has API key configured)."""
    result = []
    for engine_type, cls in ENGINE_REGISTRY.items():
        key_attr = ENGINE_API_KEY_MAP.get(engine_type, "")
        api_key = getattr(settings, key_attr, "") if key_attr else ""
        has_key = bool(api_key and api_key not in ("", "<REDACTED_CREDENTIAL>", "your-google-api-key",
                                                     "your-kimi-api-key", "your-doubao-api-key",
                                                     "pplx-your-perplexity-api-key"))
        result.append({
            "engine_type": engine_type,
            "display_name": ENGINE_DISPLAY_NAMES.get(engine_type, engine_type),
            "available": has_key,
        })
    return result
