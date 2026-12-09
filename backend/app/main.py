"""FastAPI entrypoint: CORS, auth, history, health, JSON + SSE research endpoints."""
from __future__ import annotations

import asyncio
import json
import logging
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse

from .agent.graph import run_agent, run_agent_stream
from .config import get_settings
from .db import init_db
from .models import User
from .routers import auth as auth_router
from .routers import history as history_router
from .schemas import ResearchRequest, ResearchResponse
from .security import current_user, throttle
from .services.store import save_research

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("api")
settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    if settings.secret_key.startswith("dev-insecure"):
        log.warning("SECRET_KEY is not set: using an insecure development key. Set SECRET_KEY in production.")
    init_db()
    yield


app = FastAPI(title="AI Research Agent", version="2.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=settings.allowed_origin_regex,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
app.include_router(auth_router.router)
app.include_router(history_router.router)


def _limit(user: User) -> None:
    throttle(f"research:{user.id}", settings.rate_limit_per_hour, 3600, "Hourly research limit reached. Please try again later.")


@app.exception_handler(Exception)
async def unhandled(_: Request, exc: Exception) -> JSONResponse:
    log.exception("Unhandled error: %s", exc)
    return JSONResponse({"detail": "Internal server error. Please try again."}, status_code=500)


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "ai-research-agent", "docs": "/docs", "health": "/health"}


@app.get("/health")
async def health() -> dict[str, Any]:
    return {"status": "ok", "llm_configured": settings.has_llm, "search": "tavily" if settings.has_tavily else "wikipedia-fallback"}


@app.post("/api/research", response_model=ResearchResponse)
async def research(req: ResearchRequest, user: User = Depends(current_user)) -> dict[str, Any]:
    _limit(user)
    result = await run_agent(req)
    try:
        result["history_id"] = await asyncio.to_thread(save_research, user.id, req.query, result)
    except Exception:  # noqa: BLE001
        log.exception("Could not save research")
    return result


async def _sse(req: ResearchRequest, user_id: str) -> AsyncIterator[str]:
    queue: asyncio.Queue[dict[str, Any] | None] = asyncio.Queue()

    async def producer() -> None:
        try:
            async for ev in run_agent_stream(req):
                if ev["type"] == "complete":
                    try:
                        ev["history_id"] = await asyncio.to_thread(save_research, user_id, req.query, ev)
                    except Exception:  # noqa: BLE001
                        log.exception("Could not save research")
                        ev["warnings"] = [*ev.get("warnings", []), "Could not save this report to your history."]
                await queue.put(ev)
        except Exception as exc:  # noqa: BLE001
            log.exception("Agent failed: %s", exc)
            await queue.put({"type": "error", "message": "The research agent hit an unexpected error. Please try again."})
        finally:
            await queue.put(None)

    task = asyncio.create_task(producer())
    try:
        while True:
            try:
                ev = await asyncio.wait_for(queue.get(), timeout=15)
            except asyncio.TimeoutError:
                yield ": ping\n\n"  # keep proxies from closing idle connections
                continue
            if ev is None:
                break
            yield f"data: {json.dumps(ev)}\n\n"
    finally:
        task.cancel()


@app.post("/api/research/stream")
async def research_stream(req: ResearchRequest, user: User = Depends(current_user)) -> StreamingResponse:
    _limit(user)
    return StreamingResponse(
        _sse(req, user.id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )
