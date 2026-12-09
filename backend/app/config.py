"""Central configuration, read once from environment variables."""
from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()


def _split(value: str) -> list[str]:
    return [v.strip().rstrip("/") for v in value.split(",") if v.strip()]


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str
    gemini_model: str
    tavily_api_key: str
    tavily_depth: str
    allowed_origins: list[str]
    allowed_origin_regex: str | None
    rate_limit_per_hour: int
    database_url: str
    secret_key: str
    token_days: int

    @property
    def has_llm(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def has_tavily(self) -> bool:
        return bool(self.tavily_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip(),
        tavily_api_key=os.getenv("TAVILY_API_KEY", "").strip(),
        tavily_depth=os.getenv("TAVILY_SEARCH_DEPTH", "basic").strip(),
        allowed_origins=_split(
            os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")
        ),
        allowed_origin_regex=os.getenv("ALLOWED_ORIGIN_REGEX", r"https://.*\.vercel\.app").strip()
        or None,
        rate_limit_per_hour=int(os.getenv("RATE_LIMIT_PER_HOUR", "30")),
        database_url=os.getenv("DATABASE_URL", "sqlite:///./data.db").strip(),
        secret_key=os.getenv("SECRET_KEY", "").strip() or "dev-insecure-secret-change-me-in-production",
        token_days=int(os.getenv("TOKEN_DAYS", "7")),
    )
