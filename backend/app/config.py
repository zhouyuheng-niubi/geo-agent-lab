from pathlib import Path
from pydantic_settings import BaseSettings
from functools import lru_cache

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    app_name: str = "GEOAgent"
    app_env: str = "development"
    debug: bool = True
    secret_key: str = "change-me"

    backend_port: int = 42580
    frontend_port: int = 42581
    frontend_url: str = "http://localhost:42581"

    # PostgreSQL
    postgres_host: str = "localhost"
    postgres_port: int = 15432
    postgres_db: str = "geoagent"
    postgres_user: str = "geoagent"
    postgres_password: str = "geoagent2026"

    # Redis
    redis_host: str = "localhost"
    redis_port: int = 16380
    redis_db: int = 1

    # DeepSeek (主力 LLM)
    deepseek_api_key: str = ""
    deepseek_base_url: str = "https://api.deepseek.com"
    deepseek_model: str = "deepseek-chat"

    # 阿里云百炼 DashScope (Embedding + 多模态)
    REDACTED_CREDENTIAL_NAME: str = ""
    dashscope_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    embedding_model: str = "text-embedding-v3"
    embedding_dimension: int = 1024
    dashscope_vl_model: str = "qwen-vl-max"  # 多模态视觉理解

    # OpenAI (ChatGPT)
    REDACTED_CREDENTIAL_NAME: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o"

    # Google Gemini
    REDACTED_CREDENTIAL_NAME: str = ""
    gemini_model: str = "gemini-2.0-flash"

    # Kimi (月之暗面 / Moonshot)
    kimi_api_key: str = ""
    kimi_model: str = "moonshot-v1-8k"

    # 豆包 (字节跳动 / ByteDance)
    doubao_api_key: str = ""
    doubao_model: str = "doubao-1.5-pro-32k"

    # Perplexity
    perplexity_api_key: str = ""
    perplexity_model: str = "sonar-pro"

    @property
    def database_url(self) -> str:
        return (
            f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def sync_database_url(self) -> str:
        return (
            f"postgresql://{self.postgres_user}:{self.postgres_password}"
            f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
        )

    @property
    def redis_url(self) -> str:
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"

    class Config:
        env_file = str(PROJECT_ROOT / ".env")
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
