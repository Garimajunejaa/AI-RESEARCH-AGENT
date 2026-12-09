"""Pydantic models: API contracts AND the structured report the LLM must fill."""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


# ---------- API ----------
class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    max_results: int = Field(6, ge=3, le=10)
    report_length: Literal["short", "medium", "long"] = "medium"


class Source(BaseModel):
    id: int
    title: str
    url: str
    snippet: str = ""


class ResearchResponse(BaseModel):
    report: str  # clean, render-ready markdown
    report_data: "ResearchReport"  # the structured version
    sources: list[Source]
    verified: bool
    used_fallback: bool
    warnings: list[str]
    timestamp: str
    history_id: str | None = None


# ---------- Structured report (what Gemini must return) ----------
class KeyFinding(BaseModel):
    title: str = Field(description="Short finding headline, max 12 words, plain text.")
    detail: str = Field(description="1-3 sentences with concrete facts/numbers. Plain text.")
    source_ids: list[int] = Field(description="Source numbers [n] supporting this finding.")


class ComparisonTable(BaseModel):
    title: str = Field(description="What is being compared, plain text.")
    columns: list[str] = Field(description="3-5 column headers; first column is the item name.")
    rows: list[list[str]] = Field(
        description="4-8 rows. Every row has exactly as many cells as columns. Short plain text."
    )


class AnalysisSection(BaseModel):
    heading: str = Field(description="Section heading, plain text, max 4 words.")
    points: list[str] = Field(description="Specific, source-backed points. One sentence each. Plain text.")


class ResearchReport(BaseModel):
    title: str = Field(description="Report title, plain text, max 12 words.")
    executive_summary: str = Field(
        description="One paragraph (3-5 sentences). Plain text, no headings or bullets."
    )
    key_findings: list[KeyFinding]
    comparison: ComparisonTable
    analysis_title: str = Field(description="'SWOT Analysis' in swot mode; otherwise a fitting title like 'Perspectives & Implications'.")
    analysis: list[AnalysisSection]
    analysis_supplemental: list[AnalysisSection] | None = None


class SearchPlan(BaseModel):
    queries: list[str] = Field(description="4 distinct web search queries covering overview, latest data/research, expert views, and criticism/challenges.")
    analysis_mode: Literal["swot", "perspectives"] = Field(
        description="'swot' for organizations, markets, products, institutions, policies, systems. "
        "'perspectives' for abstract, social, personal, cultural, health or scientific topics (e.g. love, stress, education trends)."
    )
    needs_recent: bool = Field(description="True if the topic asks for current / latest / these-days information.")


ResearchResponse.model_rebuild()


# ---------- Accounts ----------
class Prefs(BaseModel):
    report_length: Literal["short", "medium", "long"] = "medium"
    max_results: int = Field(6, ge=3, le=10)


class SignupIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=72)


class LoginIn(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=72)


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    avatar: str | None
    prefs: Prefs
    created_at: datetime


class AuthOut(BaseModel):
    token: str
    user: UserOut


class ProfileUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=60)
    avatar: str | None = Field(None, max_length=200_000)  # data URL (resized client-side)
    remove_avatar: bool = False
    prefs: Prefs | None = None


class PasswordChange(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=72)
    new_password: str = Field(..., min_length=8, max_length=72)


class HistorySummary(BaseModel):
    id: str
    query: str
    created_at: datetime
    summary: str
    verified: bool
    sources_count: int


class HistoryDetail(BaseModel):
    id: str
    query: str
    created_at: datetime
    result: dict
