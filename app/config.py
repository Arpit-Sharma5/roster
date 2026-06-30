import os
from dataclasses import dataclass
from functools import lru_cache


def _get_int(name: str, default: int, minimum: int = 1) -> int:
    raw_value = os.getenv(name)
    if raw_value is None:
        return default

    try:
        value = int(raw_value)
    except ValueError as exc:
        raise ValueError(f"{name} must be an integer") from exc

    if value < minimum:
        raise ValueError(f"{name} must be at least {minimum}")
    return value


def _get_origins() -> tuple[str, ...]:
    value = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    return tuple(origin.strip() for origin in value.split(",") if origin.strip())


@dataclass(frozen=True)
class Settings:
    mongo_url: str
    mongo_database: str
    redis_url: str
    ollama_host: str
    vision_model: str
    text_model: str
    upload_root: str
    max_upload_bytes: int
    max_pdf_pages: int
    job_timeout_seconds: int
    record_ttl_seconds: int
    ollama_timeout_seconds: int
    cors_origins: tuple[str, ...]


@lru_cache
def get_settings() -> Settings:
    return Settings(
        mongo_url=os.getenv(
            "MONGO_URL",
            "mongodb://localhost:27017/",
        ),
        mongo_database=os.getenv("MONGO_DATABASE", "roster"),
        redis_url=os.getenv("REDIS_URL", "redis://localhost:6379/0"),
        ollama_host=os.getenv("OLLAMA_HOST", "http://localhost:11434"),
        vision_model=os.getenv("VISION_MODEL", "qwen2.5vl"),
        text_model=os.getenv("TEXT_MODEL", "mistral"),
        upload_root=os.getenv("UPLOAD_ROOT", "uploads"),
        max_upload_bytes=_get_int("MAX_UPLOAD_BYTES", 10 * 1024 * 1024),
        max_pdf_pages=_get_int("MAX_PDF_PAGES", 10),
        job_timeout_seconds=_get_int("JOB_TIMEOUT_SECONDS", 600),
        record_ttl_seconds=_get_int("RECORD_TTL_SECONDS", 24 * 60 * 60),
        ollama_timeout_seconds=_get_int("OLLAMA_TIMEOUT_SECONDS", 300),
        cors_origins=_get_origins(),
    )
