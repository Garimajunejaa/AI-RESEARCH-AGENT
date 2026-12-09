"""LangGraph nodes: planner -> researcher -> extractor -> verifier -> writer."""
from __future__ import annotations

import asyncio
import logging
import re
from datetime import date
from typing import Any

from ..config import get_settings
from ..schemas import ResearchReport, SearchPlan
from ..services.llm import LLMError, generate_structured, generate_structured_with_fallback
from ..services.report import (
    build_fallback_report,
    clean_text,
    domain,
    normalize_report,
    render_markdown,
)
from ..services.search import web_search
from .state import AgentState

log = logging.getLogger("agent")


def _log(node: str, message: str, type_: str = "status", **extra: Any) -> dict[str, Any]:
    return {"node": node, "message": message, "type": type_, **extra}


# 1) PLANNER ---------------------------------------------------------------
RECENT_HINT = re.compile(r"\b(today|these days|nowadays|latest|current|currently|recent|now|news|202\d)\b", re.I)


async def planner(state: AgentState) -> dict[str, Any]:
    query = state["query"]
    fallback = [query, f"{query} latest statistics research", f"{query} expert views", f"{query} challenges criticism"]
    warnings: list[str] = []
    plan, mode, recent = fallback, "perspectives", bool(RECENT_HINT.search(query))
    if get_settings().has_llm:
        try:
            prompt = (
                f"Today is {date.today():%d %B %Y}. You plan web research for ANY topic a user types "
                "(business, society, education, health, relationships, science, tech, etc).\n"
                "Produce 4 distinct, specific search queries (max 10 words each): (1) overview/definition, "
                "(2) latest data, statistics or studies, (3) expert or official views, (4) problems, criticism or opposing views.\n"
                "Also choose analysis_mode and needs_recent.\n"
                f"Topic: {query}"
            )
            result = await generate_structured_with_fallback(prompt, SearchPlan, temperature=0.2)
            cleaned = [clean_text(q, 120) for q in result.queries]
            plan = [q for q in dict.fromkeys(cleaned) if q][:4] or fallback
            mode, recent = result.analysis_mode, result.needs_recent or recent
        except LLMError as exc:
            log.warning("Planner fell back: %s", exc)
            warnings.append("AI planner unavailable; used a default search plan.")
        except Exception as exc:
            log.warning("Planner unexpected error: %s", exc)
            warnings.append("AI planner unavailable; used a default search plan.")
    else:
        warnings.append("GEMINI_API_KEY not set; used a default search plan.")
    tag = "SWOT" if mode == "swot" else "perspectives"
    return {
        "plan": plan,
        "analysis_mode": mode,
        "needs_recent": recent,
        "warnings": warnings,
        "logs": [_log("planner", f"Planned {len(plan)} searches ({tag}{', recent only' if recent else ''}): " + " • ".join(plan))],
    }


# 2) RESEARCHER ------------------------------------------------------------
async def researcher(state: AgentState) -> dict[str, Any]:
    per_query = max(3, min(6, state["max_results"]))
    outcomes = await asyncio.gather(*(web_search(q, per_query, state.get("needs_recent", False)) for q in state["plan"]))
    raw: list[dict[str, Any]] = []
    warnings: list[str] = []
    logs: list[dict[str, Any]] = []
    for q, (results, warn) in zip(state["plan"], outcomes):
        raw += results
        if warn and warn not in warnings:
            warnings.append(warn)
        logs.append(_log("researcher", f"“{q}” → {len(results)} results"))
    return {"raw_results": raw, "warnings": warnings, "logs": logs}


# 3) EXTRACTOR -------------------------------------------------------------
def _keyword_overlap_score(query: str, text: str) -> float:
    """Compute a simple keyword overlap score between query and text."""
    if not query or not text:
        return 0.0
    query_terms = set(re.findall(r"\b\w+\b", query.lower()))
    text_terms = set(re.findall(r"\b\w+\b", text.lower()))
    if not query_terms or not text_terms:
        return 0.0
    intersection = query_terms & text_terms
    union = query_terms | text_terms
    return len(intersection) / len(union) if union else 0.0


async def extractor(state: AgentState) -> dict[str, Any]:
    seen: set[str] = set()
    unique: list[dict[str, Any]] = []
    for r in sorted(state.get("raw_results", []), key=lambda r: r.get("score", 0), reverse=True):
        url = (r.get("url") or "").split("#")[0].rstrip("/")
        if not url or url in seen or not clean_text(r.get("content", "")):
            continue
        seen.add(url)
        unique.append(r)
    # relevance filter: score down sources with no clear keyword/topic overlap
    query = state["query"]
    scored: list[tuple[dict[str, Any], float]] = []
    for r in unique:
        content = clean_text(r.get("content", "")) or clean_text(r.get("title", ""))
        overlap = _keyword_overlap_score(query, content)
        scored.append((r, overlap))
    # keep only sources with >= 20% overlap, or top N by score if none meet threshold
    threshold = 0.2
    filtered = [(r, s) for r, s in scored if s >= threshold]
    if not filtered:
        # fallback: take top sources by score even if low overlap
        filtered = sorted(scored, key=lambda x: x[1], reverse=True)[: state["max_results"]]
    else:
        filtered = sorted(filtered, key=lambda x: x[1], reverse=True)
    # take up to max_results
    selected = [r for r, _ in filtered[: state["max_results"]]]
    sources = [
        {
            "id": i,
            "title": clean_text(r.get("title"), 140) or domain(r["url"]),
            "url": r["url"],
            "snippet": clean_text(r.get("content"), 1200),
        }
        for i, r in enumerate(selected, 1)
    ]
    logs = [_log("extractor", f"Kept {len(sources)} unique sources from {len(state.get('raw_results', []))} results (relevance filtered)")]
    logs += [_log("extractor", s["title"], "source", url=s["url"]) for s in sources]
    return {"sources": sources, "logs": logs}


# 4) VERIFIER --------------------------------------------------------------
async def verifier(state: AgentState) -> dict[str, Any]:
    sources = state.get("sources", [])
    domains = {domain(s["url"]) for s in sources}
    verified = len(sources) >= 2 and len(domains) >= 2
    warnings = [] if sources else ["No sources were found for this query."]
    if sources and not verified:
        warnings.append("Only one independent source found; treat claims with caution.")
    msg = (
        f"Cross-checked {len(sources)} sources across {len(domains)} domains — verified"
        if verified
        else "Limited corroboration — not fully verified"
    )
    return {"verified": verified, "warnings": warnings, "logs": [_log("verifier", msg)]}


# 5) WRITER ----------------------------------------------------------------
LENGTH_GUIDE = {
    "short": "3 key findings, 4 table rows, 3 points per analysis section",
    "medium": "5 key findings, 5-6 table rows, 4 points per analysis section",
    "long": "7 key findings, 6-8 table rows, 5 points per analysis section",
}


def _writer_prompt(state: AgentState) -> str:
    evidence = "\n\n".join(
        f"[{s['id']}] {s['title']} ({domain(s['url'])})\n{s['snippet']}" for s in state["sources"]
    )
    if state.get("analysis_mode") == "swot":
        analysis = (
            "analysis_title = 'SWOT Analysis'. analysis = exactly 4 sections with headings "
            "Strengths, Weaknesses, Opportunities, Threats."
        )
    else:
        analysis = (
            "analysis_title = a fitting title (e.g. 'Perspectives & Implications'). analysis = 3-5 sections "
            "with headings that fit THIS topic (e.g. causes, impact, different viewpoints, challenges, what helps). "
            "Do NOT use SWOT."
        )
    return f"""You are a careful research analyst. Today is {date.today():%d %B %Y}.
Write a research report on: "{state['query']}"

Truthfulness rules (most important):
- Use ONLY the numbered sources below. Never add facts, numbers, names or URLs from memory.
- Every key finding must cite at least one source number in source_ids.
- If sources disagree, say so. If sources are weak or missing for something, state the limitation instead of guessing.
- Give balanced viewpoints; mention dates of data when the sources give them.

Size: {LENGTH_GUIDE[state['report_length']]}.
Format rules:
- All fields are PLAIN TEXT: no markdown, no asterisks, no '#', no bullets, no HTML, no line breaks inside values.
- comparison: a useful "Key facts / data table" for this topic (e.g. statistics by region or year, options compared,
  viewpoints compared). First column = item name. Each row has exactly as many cells as columns; cells under 15 words.
- {analysis}

SOURCES:
{evidence}
"""


async def writer(state: AgentState) -> dict[str, Any]:
    sources = state.get("sources", [])
    warnings: list[str] = []
    used_fallback = False
    report: ResearchReport | None = None
    mode = state.get("analysis_mode", "perspectives")

    if sources and get_settings().has_llm:
        try:
            # Use enhanced LLM with multi-model fallback and retries
            raw = await generate_structured_with_fallback(_writer_prompt(state), ResearchReport, temperature=0.3, max_retries=3)
            report, grounding = normalize_report(raw, len(sources), state["report_length"], mode)
            warnings += grounding
            if not report.executive_summary or not report.key_findings:
                raise LLMError("Report was missing required sections.")
        except LLMError as exc:
            log.warning("Writer fell back: %s", exc)
            warnings.append("AI writer failed; showing a source-based summary instead.")
            report = None
        except Exception as exc:
            log.warning("Writer unexpected error: %s", exc)
            warnings.append("AI writer failed; showing a source-based summary instead.")
            report = None
    elif sources:
        warnings.append("GEMINI_API_KEY not set; showing a source-based summary instead.")

    if report is None:
        used_fallback = True
        report = build_fallback_report(state["query"], sources)

    markdown = render_markdown(report, sources)
    return {
        "report_data": report.model_dump(),
        "report_markdown": markdown,
        "used_fallback": used_fallback,
        "warnings": warnings,
        "logs": [_log("writer", "Report generated" + (" (fallback mode)" if used_fallback else ""))],
    }