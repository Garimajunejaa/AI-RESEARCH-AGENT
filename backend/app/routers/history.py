from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Research, User, utc
from ..schemas import HistoryDetail, HistorySummary
from ..security import current_user

router = APIRouter(prefix="/api/history", tags=["history"])


def _summary(r: Research) -> HistorySummary:
    return HistorySummary(id=r.id, query=r.query, created_at=utc(r.created_at), summary=r.summary, verified=r.verified, sources_count=r.sources_count)


def _detail(r: Research) -> HistoryDetail:
    return HistoryDetail(id=r.id, query=r.query, created_at=utc(r.created_at), result=json.loads(r.result_json))


@router.get("", response_model=list[HistorySummary])
def list_history(
    q: str | None = Query(None, max_length=100),
    limit: int = Query(100, ge=1, le=200),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> list[HistorySummary]:
    stmt = select(Research).where(Research.user_id == user.id)
    if q and q.strip():
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Research.query.ilike(like), Research.summary.ilike(like), Research.result_json.ilike(like)))
    rows = db.scalars(stmt.order_by(Research.created_at.desc()).limit(limit))
    return [_summary(r) for r in rows]


@router.get("/export", response_model=list[HistoryDetail])
def export_history(user: User = Depends(current_user), db: Session = Depends(get_db)) -> list[HistoryDetail]:
    rows = db.scalars(select(Research).where(Research.user_id == user.id).order_by(Research.created_at.desc()))
    return [_detail(r) for r in rows]


@router.get("/{rid}", response_model=HistoryDetail)
def get_history(rid: str, user: User = Depends(current_user), db: Session = Depends(get_db)) -> HistoryDetail:
    row = db.get(Research, rid)
    if not row or row.user_id != user.id:
        raise HTTPException(404, "Research not found.")
    return _detail(row)


@router.delete("/{rid}", status_code=204)
def delete_history(rid: str, user: User = Depends(current_user), db: Session = Depends(get_db)) -> Response:
    row = db.get(Research, rid)
    if not row or row.user_id != user.id:
        raise HTTPException(404, "Research not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=204)


@router.delete("", status_code=204)
def clear_history(user: User = Depends(current_user), db: Session = Depends(get_db)) -> Response:
    db.execute(delete(Research).where(Research.user_id == user.id))
    db.commit()
    return Response(status_code=204)
