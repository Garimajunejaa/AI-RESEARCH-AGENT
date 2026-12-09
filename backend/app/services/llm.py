"""Gemini client that returns validated Pydantic objects (JSON-schema enforced)."""
from __future__ import annotations

import asyncio
import json
import logging
import re
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

from ..config import get_settings

log = logging.getLogger("llm")
T = TypeVar("T", bound=BaseModel)
_client: genai.Client | None = None


class LLMError(RuntimeError):
    pass


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        key = get_settings().gemini_api_key
        if not key:
            raise LLMError("GEMINI_API_KEY is not set.")
        _client = genai.Client(api_key=key)
    return _client


def _extract_json(text: str) -> str:
    text = text.strip()
    fence = re.match(r"^```(?:json)?\s*(.*?)\s*```$", text, re.S)
    if fence:
        text = fence.group(1)
    start, end = text.find("{"), text.rfind("}")
    return text[start : end + 1] if start != -1 and end > start else text


async def generate_structured(prompt: str, schema: type[T], temperature: float = 0.3, timeout_sec: int = 60) -> T:
    """Call Gemini with a response schema; retry with backoff and fallback models if needed."""
    client = _get_client()
    settings = get_settings()
    models_to_try = [settings.gemini_model]
    # Add fallback models if available
    if settings.gemini_model != "gemini-2.0-flash":
        models_to_try.append("gemini-2.0-flash")
    if settings.gemini_model != "gemini-1.5-flash":
        models_to_try.append("gemini-1.5-flash")

    last_err: Exception | None = None
    for model in models_to_try:
        for attempt in range(2):
            try:
                # Add timeout wrapper
                async def call_model():
                    return await client.aio.models.generate_content(
                        model=model,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            response_schema=schema,
                            temperature=temperature if attempt == 0 else 0.1,
                        ),
                    )

                resp = await asyncio.wait_for(call_model(), timeout=timeout_sec)
                raw = resp.text or ""
                return schema.model_validate(json.loads(_extract_json(raw)))
            except (ValidationError, json.JSONDecodeError) as exc:
                last_err = exc
                log.warning("Structured output invalid (model=%s, attempt=%s): %s", model, attempt + 1, exc)
            except asyncio.TimeoutError:
                last_err = LLMError(f"Request timed out after {timeout_sec}s")
                log.warning("LLM request timeout (model=%s, attempt=%s)", model, attempt + 1)
            except Exception as exc:  # noqa: BLE001 - network/quota/etc.
                last_err = exc
                # Check for rate limiting / quota errors
                err_str = str(exc).lower()
                if any(kw in err_str for kw in ["rate limit", "quota", "429", "resource exhausted"]):
                    log.warning("Rate limited on model %s, trying next model", model)
                    break  # Try next model
                if attempt == 0:
                    continue  # Retry once with lower temp
                raise LLMError(f"Gemini request failed: {exc}") from exc
        log.warning("Exhausted attempts for model %s", model)

    raise LLMError(f"All models failed. Last error: {last_err}")


async def generate_structured_with_fallback(
    prompt: str, schema: type[T], temperature: float = 0.3, max_retries: int = 3
) -> T:
    """
    Enhanced wrapper with exponential backoff and multiple model fallback.
    """
    models = [
        get_settings().gemini_model,
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        "gemini-1.5-pro",
    ]
    # Deduplicate while preserving order
    seen = set()
    models = [m for m in models if not (m in seen or seen.add(m))]

    last_err: Exception | None = None
    for model in models:
        for attempt in range(max_retries):
            try:
                client = _get_client()
                resp = await asyncio.wait_for(
                    client.aio.models.generate_content(
                        model=model,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            response_schema=schema,
                            temperature=temperature if attempt == 0 else 0.1,
                        ),
                    ),
                    timeout=60,
                )
                raw = resp.text or ""
                return schema.model_validate(json.loads(_extract_json(raw)))
            except (ValidationError, json.JSONDecodeError) as exc:
                last_err = exc
                log.warning("Structured output invalid (model=%s, attempt=%s): %s", model, attempt + 1, exc)
            except asyncio.TimeoutError:
                last_err = LLMError("Request timed out after 60s")
                log.warning("LLM request timeout (model=%s, attempt=%s)", model, attempt + 1)
            except Exception as exc:
                last_err = exc
                err_str = str(exc).lower()
                if any(kw in err_str for kw in ["rate limit", "quota", "429", "resource exhausted"]):
                    log.warning("Rate limited on model %s, trying next model", model)
                    break
                if attempt < max_retries - 1:
                    await asyncio.sleep(2 ** attempt)  # Exponential backoff
                    continue
                raise LLMError(f"Gemini request failed: {exc}") from exc
        log.warning("Exhausted attempts for model %s", model)

    raise LLMError(f"All models and retries exhausted. Last error: {last_err}")
