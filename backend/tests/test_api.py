import json

import pytest
from fastapi.testclient import TestClient

from app import main
from app.agent import nodes
from app.schemas import AnalysisSection, ComparisonTable, KeyFinding, ResearchReport, SearchPlan


MODE = {"m": "swot"}


class FakeSettings:
    has_llm = True
    has_tavily = False


async def fake_search(query: str, limit: int = 5, recent: bool = False):
    return [
        {"title": f"{query} A", "url": "https://a.com/x", "content": "Alpha content " * 10, "score": 0.9},
        {"title": f"{query} B", "url": "https://b.org/y", "content": "Beta content " * 10, "score": 0.8},
    ], None


async def fake_llm(prompt, schema, temperature=0.3):
    if schema is SearchPlan:
        return SearchPlan(queries=["q one", "q two"], analysis_mode=MODE["m"], needs_recent=True)
    return ResearchReport(
        title="T", executive_summary="Summary.",
        key_findings=[KeyFinding(title="F", detail="D", source_ids=[1])],
        comparison=ComparisonTable(title="C", columns=["A", "B"], rows=[["1", "2"]]),
        analysis_title="SWOT Analysis" if MODE["m"] == "swot" else "Perspectives & Implications",
        analysis=[AnalysisSection(heading=h, points=["p"]) for h in (["Strengths", "Weaknesses", "Opportunities", "Threats"] if MODE["m"] == "swot" else ["Psychology", "Culture"])],
    )


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(nodes, "web_search", fake_search)
    monkeypatch.setattr(nodes, "generate_structured", fake_llm)
    monkeypatch.setattr(nodes, "get_settings", lambda: FakeSettings())
    MODE["m"] = "swot"
    c = TestClient(main.app)
    tok = c.post("/api/auth/signup", json={"name": "Test", "email": "t@example.com", "password": "password123"}).json()["token"]
    c.headers.update({"Authorization": f"Bearer {tok}"})
    return c


def test_health(client):
    assert client.get("/health").json()["status"] == "ok"


def test_json_endpoint(client):
    r = client.post("/api/research", json={"query": "electric scooters"})
    body = r.json()
    assert r.status_code == 200 and body["verified"] and not body["used_fallback"]
    assert "## SWOT Analysis" in body["report"] and len(body["sources"]) == 2


def test_topic_adaptive_analysis(client):
    MODE["m"] = "perspectives"
    body = client.post("/api/research", json={"query": "love"}).json()
    assert "## Perspectives & Implications" in body["report"] and "SWOT" not in body["report"]
    MODE["m"] = "swot"
    body = client.post("/api/research", json={"query": "school conditions"}).json()
    assert "## SWOT Analysis" in body["report"]


def test_stream_endpoint_order(client):
    with client.stream("POST", "/api/research/stream", json={"query": "electric scooters"}) as r:
        events = [json.loads(l[6:]) for l in r.iter_lines() if l.startswith("data: ")]
    types = [e["type"] for e in events]
    assert types[0] == "status" and types[-1] == "complete" and "source" in types
    running = [e["node"] for e in events if e["type"] == "status" and e.get("state") == "running"]
    assert running == ["planner", "researcher", "extractor", "verifier", "writer"]


def test_llm_failure_falls_back(client, monkeypatch):
    from app.services.llm import LLMError

    async def boom(*a, **k):
        raise LLMError("quota")

    monkeypatch.setattr(nodes, "generate_structured", boom)
    body = client.post("/api/research", json={"query": "electric scooters"}).json()
    assert body["used_fallback"] and "## Sources" in body["report"] and body["warnings"]


def test_validation_and_cors(client):
    assert client.post("/api/research", json={"query": "x"}).status_code == 422
    r = client.options(
        "/api/research/stream",
        headers={"Origin": "https://my-app.vercel.app", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"},
    )
    assert r.headers.get("access-control-allow-origin") == "https://my-app.vercel.app"
