from __future__ import annotations

import operator
from typing import Annotated, Any, TypedDict


class AgentState(TypedDict, total=False):
    # inputs
    query: str
    max_results: int
    report_length: str
    # working data
    plan: list[str]
    analysis_mode: str
    needs_recent: bool
    raw_results: list[dict[str, Any]]
    sources: list[dict[str, Any]]
    verified: bool
    # outputs
    report_data: dict[str, Any]
    report_markdown: str
    used_fallback: bool
    # accumulators (lists are appended across nodes)
    warnings: Annotated[list[str], operator.add]
    logs: Annotated[list[dict[str, Any]], operator.add]
