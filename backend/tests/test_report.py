from app.schemas import AnalysisSection, ComparisonTable, KeyFinding, ResearchReport
from app.services.report import normalize_report, render_markdown

SOURCES = [{"id": 1, "title": "Example", "url": "https://www.example.com/a"}]


def _messy() -> ResearchReport:
    return ResearchReport(
        title="## **Messy** Title",
        executive_summary="# Summary\n- bullet **bold** text",
        key_findings=[KeyFinding(title="**Big**", detail="1. Revenue | grew", source_ids=[1, 9])],
        comparison=ComparisonTable(title="T", columns=["Name", "Value | x", "Other"], rows=[["A", "1"], ["B", "2", "3", "4"]]),
        analysis_title="x",
        analysis=[AnalysisSection(heading="Strengths", points=["- strong"]), AnalysisSection(heading="Opportunities", points=["* big"]), AnalysisSection(heading="Threats", points=["<b>risk</b>"])],
    )


def test_normalize_and_render_clean_markdown():
    rep, _ = normalize_report(_messy(), 1, "medium", "swot")
    md = render_markdown(rep, SOURCES)
    assert "# Messy Title" in md and "**Messy**" not in md
    for h in ("## Executive Summary", "## Key Findings", "## Comparison / Data Table", "## SWOT Analysis", "## Sources"):
        assert h in md
    # table: header, separator and equal cell counts
    rows = [l for l in md.splitlines() if l.startswith("|")]
    assert len(rows) == 4 and len({l.count("|") for l in rows}) == 1
    assert "[9]" not in md and "[1]" in md  # invalid citation dropped
    assert "- strong" in md and "- big" in md and "<b>" not in md
    assert "1. [Example](https://www.example.com/a)" in md


def test_perspectives_mode_has_no_swot_and_grounding():
    r = _messy()
    r.key_findings.append(KeyFinding(title="Uncited", detail="x", source_ids=[]))
    r.key_findings.append(KeyFinding(title="Second", detail="y", source_ids=[1]))
    r.analysis_title = "Views on love"
    rep, warns = normalize_report(r, 1, "medium", "perspectives")
    md = render_markdown(rep, SOURCES)
    assert "## Views on love" in md and "SWOT" not in md
    assert "Uncited" not in md and any("without a source" in w for w in warns)
