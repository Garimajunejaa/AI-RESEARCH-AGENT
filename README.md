# AI Research Agent

Autonomous multi-step research agent that turns any strategic question into a polished intelligence brief — live web research, cross-verified sources, visual charts, a SWOT matrix, and one-click export to Markdown, HTML, or print-friendly PDF.

## Key Features

- **Curated research templates** — launch a brief with one click from pre-built topics across AI & Tech, Market, Economy, Product, Climate, and Deep Concepts.
- **Multi-step research synthesis** — LangGraph-powered pipeline: plan → search → extract → verify → write. Decomposes your topic into targeted queries, gathers live sources, and synthesizes findings.
- **Charts & SWOT matrix** — comparative bar charts, source distribution pie chart, and a 2×2 SWOT intelligence matrix rendered inline in every report.
- **Verified sources** — every key finding cites numbered sources; reports include a Verified Sources grid with citations and domains.
- **Export** — download reports as Markdown (`.md`), HTML (`.html`), or print-ready PDF.
- **Auth & history** — JWT-based auth, saved briefs, per-user history with re-run support.
- **Graceful fallbacks** — when the LLM or search API is rate-limited or unavailable, the app falls back to deterministic source-based summaries and Wikipedia/keyless search so reports still generate.

## Tech Stack

**Frontend** (`frontend/`)
- React 18 + TypeScript, Vite
- Tailwind CSS
- React Router DOM, Recharts (charts), Lucide React (icons), react-markdown + remark-gfm

**Backend** (`backend/`)
- FastAPI (Python 3.12), Pydantic v2, SQLAlchemy 2.x
- Google Gen AI SDK (Gemini), LangGraph 1.x agent graph
- Tavily Search API with Wikipedia keyless fallback
- PostgreSQL-compatible (psycopg[binary]); SQLite default for local dev
- bcrypt + PyJWT for auth

## Local Setup

### Backend

```bash
cd backend
python -m venv .venv
# On Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env` (never commit real secrets):

```
DATABASE_URL=sqlite:///./data.db
SECRET_KEY=change-me-in-production
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
TAVILY_API_KEY=your_tavily_api_key
TAVILY_SEARCH_DEPTH=basic
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
ALLOWED_ORIGIN_REGEX=https://.*\.vercel\.app
RATE_LIMIT_PER_HOUR=30
TOKEN_DAYS=7
```

Run:

```bash
uvicorn app.main:app --reload --port 8000
```

API docs: `http://localhost:8000/docs` | Health: `http://localhost:8000/health`

### Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:8000
```

Run:

```bash
npm run dev
# http://localhost:5173
```

Build:

```bash
npm run build
npm run preview
```

## Deployment

- **Backend:** Render (`render.yaml`) — `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Frontend:** Vercel (`frontend/vercel.json`) — Vite SPA with history fallback

## Graceful Source-Based Fallback

If `GEMINI_API_KEY` is unset or the LLM/search APIs are rate-limited (429/quota), the agent degrades gracefully:

- **Search:** Tavily is preferred; without a key or on failure it falls back to keyless Wikipedia search.
- **Writer:** if the LLM fails, a deterministic source-based summary (`build_fallback_report`) renders from gathered sources instead — so you still get a structured brief with citations, charts, and SWOT content.

No report is ever left blank due to an API outage.