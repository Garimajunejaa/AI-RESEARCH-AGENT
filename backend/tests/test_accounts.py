import json

import pytest
from fastapi.testclient import TestClient

from app import main
from app.agent import nodes
from tests.test_api import FakeSettings, fake_llm, fake_search

AVATAR = "data:image/jpeg;base64,/9j/4AAQSkZJRg=="


@pytest.fixture
def c(monkeypatch):
    monkeypatch.setattr(nodes, "web_search", fake_search)
    monkeypatch.setattr(nodes, "generate_structured", fake_llm)
    monkeypatch.setattr(nodes, "get_settings", lambda: FakeSettings())
    return TestClient(main.app)


def signup(c, email="a@example.com", name="Asha"):
    r = c.post("/api/auth/signup", json={"name": name, "email": email, "password": "password123"})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_auth_flow(c):
    assert c.post("/api/research", json={"query": "abc def"}).status_code == 401
    h = signup(c)
    assert c.post("/api/auth/signup", json={"name": "X", "email": "A@example.com", "password": "password123"}).status_code == 409
    assert c.post("/api/auth/login", json={"email": "a@example.com", "password": "wrong-pass"}).status_code == 401
    ok = c.post("/api/auth/login", json={"email": "A@Example.com", "password": "password123"})
    assert ok.status_code == 200 and ok.json()["user"]["name"] == "Asha"
    assert c.get("/api/me", headers=h).json()["email"] == "a@example.com"
    assert c.get("/api/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    assert c.post("/api/auth/signup", json={"name": "X", "email": "bad", "password": "password123"}).status_code == 422


def test_profile_prefs_password_delete(c):
    h = signup(c)
    r = c.patch("/api/me", headers=h, json={"name": "  New Name ", "avatar": AVATAR, "prefs": {"report_length": "long", "max_results": 8}})
    u = r.json()
    assert u["name"] == "New Name" and u["avatar"] == AVATAR and u["prefs"] == {"report_length": "long", "max_results": 8}
    assert c.patch("/api/me", headers=h, json={"avatar": "http://evil/x.png"}).status_code == 422
    assert c.patch("/api/me", headers=h, json={"remove_avatar": True}).json()["avatar"] is None
    assert c.post("/api/me/password", headers=h, json={"current_password": "nope", "new_password": "newpassword1"}).status_code == 400
    assert c.post("/api/me/password", headers=h, json={"current_password": "password123", "new_password": "newpassword1"}).status_code == 204
    assert c.post("/api/auth/login", json={"email": "a@example.com", "password": "newpassword1"}).status_code == 200
    assert c.delete("/api/me", headers=h).status_code == 204
    assert c.get("/api/me", headers=h).status_code == 401


def test_history_saved_per_user(c):
    h1, h2 = signup(c, "one@example.com"), signup(c, "two@example.com")
    with c.stream("POST", "/api/research/stream", headers=h1, json={"query": "school conditions"}) as r:
        events = [json.loads(l[6:]) for l in r.iter_lines() if l.startswith("data: ")]
    rid = events[-1]["history_id"]
    assert rid
    lst = c.get("/api/history", headers=h1).json()
    assert lst[0]["created_at"].endswith(("Z", "+00:00"))
    assert len(lst) == 1 and lst[0]["query"] == "school conditions" and lst[0]["sources_count"] == 2
    full = c.get(f"/api/history/{rid}", headers=h1).json()
    assert "## SWOT Analysis" in full["result"]["report"]
    # isolation
    assert c.get("/api/history", headers=h2).json() == []
    assert c.get(f"/api/history/{rid}", headers=h2).status_code == 404
    assert c.delete(f"/api/history/{rid}", headers=h2).status_code == 404
    # search, export, delete, clear
    assert len(c.get("/api/history?q=school", headers=h1).json()) == 1
    assert c.get("/api/history?q=zzzz", headers=h1).json() == []
    assert len(c.get("/api/history/export", headers=h1).json()) == 1
    assert c.delete(f"/api/history/{rid}", headers=h1).status_code == 204
    c.post("/api/research", headers=h1, json={"query": "love"})
    assert c.delete("/api/history", headers=h1).status_code == 204
    assert c.get("/api/history", headers=h1).json() == []
