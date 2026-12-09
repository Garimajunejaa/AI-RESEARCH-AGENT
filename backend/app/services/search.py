"""Web search: Tavily (preferred) with a keyless Wikipedia fallback."""
from __future__ import annotations

import logging
from typing import Any

import httpx

from ..config import get_settings

log = logging.getLogger("search")
UA = {"User-Agent": "AI-Research-Agent/1.0 (https://github.com/Garimajunejaa)"}


async def _tavily(client: httpx.AsyncClient, query: str, limit: int, recent: bool) -> list[dict[str, Any]]:
    resp = await client.post(
        "https://api.tavily.com/search",
        headers={"Authorization": f"Bearer {get_settings().tavily_api_key}"},
        json={
            "query": query,
            "max_results": limit,
            "search_depth": get_settings().tavily_depth,
            **({"time_range": "year"} if recent else {}),
        },
    )
    resp.raise_for_status()
    return [
        {
            "title": r.get("title") or r.get("url", ""),
            "url": r.get("url", ""),
            "content": r.get("content", ""),
            "score": float(r.get("score") or 0.0),
        }
        for r in resp.json().get("results", [])
        if r.get("url")
    ]


async def _wikipedia(client: httpx.AsyncClient, query: str, limit: int) -> list[dict[str, Any]]:
    resp = await client.get(
        "https://en.wikipedia.org/w/api.php",
        headers=UA,
        params={
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrsearch": query,
            "gsrlimit": limit,
            "prop": "extracts",
            "exintro": 1,
            "explaintext": 1,
            "exlimit": "max",
        },
    )
    resp.raise_for_status()
    pages = (resp.json().get("query") or {}).get("pages", {})
    out = []
    for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
        out.append(
            {
                "title": p.get("title", ""),
                "url": f"https://en.wikipedia.org/?curid={p['pageid']}",
                "content": (p.get("extract") or "")[:1500],
                "score": 0.3,
            }
        )
    return out


async def web_search(query: str, limit: int = 5, recent: bool = False) -> tuple[list[dict[str, Any]], str | None]:
    """Returns (results, warning). Never raises."""
    warning = None
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
        if get_settings().has_tavily:
            try:
                results = await _tavily(client, query, limit, recent)
                if results:
                    return results, None
                warning = "Tavily returned no results; used Wikipedia fallback."
            except Exception as exc:  # noqa: BLE001
                log.warning("Tavily failed: %s", exc)
                warning = "Tavily search failed; used Wikipedia fallback."
        else:
            warning = "TAVILY_API_KEY not set; used Wikipedia fallback search."
        try:
            return await _wikipedia(client, query, limit), warning
        except Exception as exc:  # noqa: BLE001
            log.warning("Wikipedia failed: %s", exc)
            return [], "All search providers failed."
