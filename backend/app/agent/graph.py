"""LangGraph assembly + streaming runner."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, AsyncIterator

from langgraph.graph import END, START, StateGraph

from ..schemas import ResearchRequest
from .nodes import extractor, planner, researcher, verifier, writer
from .state import AgentState

STEPS: list[tuple[str, str]] = [
    ("planner", "Planning research strategy"),
    ("researcher", "Searching the web"),
    ("extractor", "Extracting & ranking sources"),
    ("verifier", "Verifying sources"),
    ("writer", "Writing structured report"),
]
_FUNCS = {"planner": planner, "researcher": researcher, "extractor": extractor, "verifier": verifier, "writer": writer}


def build_graph():
    g = StateGraph(AgentState)
    for name, _ in STEPS:
        g.add_node(name, _FUNCS[name])
    g.add_edge(START, STEPS[0][0])
    for (a, _), (b, _) in zip(STEPS, STEPS[1:]):
        g.add_edge(a, b)
    g.add_edge(STEPS[-1][0], END)
    return g.compile()


GRAPH = build_graph()


def _initial(req: ResearchRequest) -> AgentState:
    return {
        "query": req.query.strip(),
        "max_results": req.max_results,
        "report_length": req.report_length,
        "warnings": [],
        "logs": [],
    }


async def run_agent_stream(req: ResearchRequest) -> AsyncIterator[dict[str, Any]]:
    """Yield UI events: status / source / complete."""
    labels = dict(STEPS)
    order = [n for n, _ in STEPS]
    final: dict[str, Any] = {"warnings": []}
    yield {"type": "status", "node": order[0], "state": "running", "message": labels[order[0]]}

    async for update in GRAPH.astream(_initial(req), stream_mode="updates"):
        for node, delta in update.items():
            delta = delta or {}
            for entry in delta.get("logs", []):
                if entry["type"] == "source":
                    yield {"type": "source", "node": node, "title": entry["message"], "url": entry["url"]}
                else:
                    yield {"type": "status", "node": node, "state": "info", "message": entry["message"]}
            for k, v in delta.items():
                if k == "warnings":
                    final["warnings"] += v
                elif k != "logs":
                    final[k] = v
            yield {"type": "status", "node": node, "state": "done", "message": labels[node]}
            idx = order.index(node)
            if idx + 1 < len(order):
                nxt = order[idx + 1]
                yield {"type": "status", "node": nxt, "state": "running", "message": labels[nxt]}

    yield {
        "type": "complete",
        "report": final.get("report_markdown", ""),
        "report_data": final.get("report_data"),
        "sources": [{k: s[k] for k in ("id", "title", "url", "snippet")} for s in final.get("sources", [])],
        "verified": bool(final.get("verified")),
        "used_fallback": bool(final.get("used_fallback")),
        "warnings": list(dict.fromkeys(final["warnings"])),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


async def run_agent(req: ResearchRequest) -> dict[str, Any]:
    result: dict[str, Any] = {}
    async for ev in run_agent_stream(req):
        if ev["type"] == "complete":
            result = ev
    return result
