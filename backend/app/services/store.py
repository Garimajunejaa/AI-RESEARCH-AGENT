"""Persistence helpers for research history (own DB session; safe to run in a thread)."""
from __future__ import annotations

import json
from typing import Any

from ..db import SessionLocal
from ..models import Research


def summary_of(result: dict[str, Any]) -> str:
    data = result.get("report_data") or {}
    return (data.get("executive_summary") or "")[:220]


def save_research(user_id: str, query: str, result: dict[str, Any]) -> str:
    clean = {k: v for k, v in result.items() if k != "type"}
    with SessionLocal() as db:
        row = Research(
            user_id=user_id,
            query=query.strip()[:500],
            summary=summary_of(clean),
            verified=bool(clean.get("verified")),
            sources_count=len(clean.get("sources", [])),
            result_json=json.dumps(clean),
        )
        db.add(row)
        db.commit()
        return row.id
