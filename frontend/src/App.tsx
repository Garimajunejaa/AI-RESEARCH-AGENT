import {
  Sparkles,
  TrendingUp,
  BarChart3,
  ShieldCheck,
  Lightbulb,
  Users,
  Cpu,
  BookOpen,
  Database,
  Zap as ZapIcon,
} from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import { Outlet, Routes, Route, useLocation, Link } from "react-router-dom";
import AgentProgress from "./components/AgentProgress";
import AuthPage from "./components/AuthPage";
import AboutView from "./components/AboutView";
import ContactView from "./components/ContactView";
import HistoryView from "./components/HistoryView";
import ProfileModal from "./components/ProfileModal";
import ReportView from "./components/ReportView";
import SearchForm from "./components/SearchForm";
import SettingsView from "./components/SettingsView";
import TopBar from "./components/TopBar";
import { useHistory } from "./hooks/useHistory";
import { useResearch } from "./hooks/useResearch";
import { useAuth } from "./lib/auth";
import type { ResearchRequest, ResearchResult, User } from "./lib/types";

function DashboardLayout({ children, user }: { children?: React.ReactNode; user: User }) {
  const { logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="flex h-screen flex-col bg-[#0b1120] text-slate-100">
      <TopBar user={user} onLogout={logout} />

      <main className="min-w-0 flex-1 overflow-y-auto bg-[#0b1120] px-4 sm:px-6">
        {children || <Outlet />}
      </main>

      {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
    </div>
  );
}

function DashboardHome({ user }: { user: User }) {
  const history = useHistory();
  const { load } = history;

  const [activeQuery, setActiveQuery] = useState<string | undefined>();
  const [openError, setOpenError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  useEffect(() => {
    void load();
  }, [load]);

  const onComplete = useCallback(
    (q: string, result: ResearchResult) => {
      if (!result.history_id) return;
      history.add({
        id: result.history_id,
        query: q,
        created_at: result.timestamp,
        summary: (result.report_data?.executive_summary ?? "").slice(0, 220),
        verified: result.verified,
        sources_count: result.sources.length,
      });
      setActiveQuery(q);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [history.add]
  );

  const { isRunning, steps, logs, result, error, run, stop } = useResearch(onComplete);

  const start = (req: ResearchRequest) => {
    setActiveQuery(req.query);
    setOpenError(null);
    void run(req);
  };

  const showError = error ?? openError;
  const historyItems = Array.isArray(history.items) ? history.items : [];

  const CATEGORIES = [
    { id: "all", label: "All", color: "slate" },
    { id: "ai", label: "AI & Tech", color: "indigo" },
    { id: "market", label: "Market", color: "sky" },
    { id: "economy", label: "Economy", color: "emerald" },
    { id: "climate", label: "Climate", color: "amber" },
    { id: "product", label: "Product", color: "violet" },
    { id: "concept", label: "Deep Concepts", color: "rose" },
  ] as const;

  const getChipColor = (color: string) => {
    switch (color) {
      case "indigo":
        return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/25";
      case "sky":
        return "bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/25";
      case "emerald":
        return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25";
      case "violet":
        return "bg-violet-500/15 text-violet-300 border-violet-500/30 hover:bg-violet-500/25";
      case "amber":
        return "bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25";
      case "rose":
        return "bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25";
      default:
        return "bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-800";
    }
  };

  const getActiveChipColor = (color: string) => {
    switch (color) {
      case "sky":
        return "bg-sky-600 text-white border-sky-500 shadow-sm shadow-sky-600/30";
      case "emerald":
        return "bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/30";
      case "violet":
        return "bg-violet-600 text-white border-violet-500 shadow-sm shadow-violet-600/30";
      case "amber":
        return "bg-amber-600 text-white border-amber-500 shadow-sm shadow-amber-600/30";
      case "rose":
        return "bg-rose-600 text-white border-rose-500 shadow-sm shadow-rose-600/30";
      default:
        return "bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-600/30";
    }
  };

  // 6 symmetrical cards (2 balanced rows of 3 on desktop)
  const PROMPT_TEMPLATES = [
    {
      id: "ai-1",
      category: "AI & Tech Trends",
      categoryId: "ai",
      title: "Generative AI Market Landscape",
      preview:
        "Analyze the competitive landscape, key players, and market trajectory for generative AI platforms.",
      color: "indigo",
      icon: Cpu,
      query: "Generative AI market landscape and competitive dynamics",
    },
    {
      id: "market-1",
      category: "Market & Competitive Analysis",
      categoryId: "market",
      title: "SaaS Competitive Positioning Framework",
      preview:
        "Compare pricing, features, and market positioning for B2B SaaS companies in a specific vertical.",
      color: "sky",
      icon: BarChart3,
      query: "SaaS competitive positioning framework for B2B vertical",
    },
    {
      id: "economy-1",
      category: "Global Macro & Economy",
      categoryId: "economy",
      title: "Interest Rate Impact on Venture Capital",
      preview:
        "Assess how central bank rate shifts affect startup funding, valuations, and exit activity.",
      color: "emerald",
      icon: TrendingUp,
      query: "Interest rate impact on venture capital and startup funding",
    },
    {
      id: "climate-1",
      category: "Climate & Energy",
      categoryId: "climate",
      title: "Renewable Energy Investment Outlook",
      preview:
        "Evaluate market opportunities, policy incentives, and technology readiness for clean energy sectors.",
      color: "amber",
      icon: Lightbulb,
      query: "Renewable energy investment outlook and policy incentives",
    },
    {
      id: "product-1",
      category: "Product Strategy",
      categoryId: "product",
      title: "Product-Market Fit Validation Blueprint",
      preview:
        "Design a research framework to validate product-market fit for early-stage B2B products.",
      color: "violet",
      icon: ShieldCheck,
      query: "Product-market fit validation framework for early-stage B2B",
    },
    {
      id: "concept-1",
      category: "Deep Concept Explorer",
      categoryId: "concept",
      title: "Future of Work & Distributed Teams",
      preview:
        "Explore emerging models for remote collaboration, async workflows, and organizational design.",
      color: "rose",
      icon: Users,
      query: "Future of work distributed teams remote collaboration models",
    },
  ];

  const PIPELINE_STEPS = [
    {
      num: "01",
      title: "Multi-Query Search",
      desc: "Decompose topic into targeted search strategies covering overview, data, expert views, and trade-offs.",
    },
    {
      num: "02",
      title: "Source Cross-Check",
      desc: "Extract unique sources, check domain diversity, and highlight claims with strong corroboration.",
    },
    {
      num: "03",
      title: "Charts & SWOT Synthesis",
      desc: "Generate comparative charts, metric breakdowns, and a 4-quadrant SWOT from verified findings.",
    },
    {
      num: "04",
      title: "Export Brief",
      desc: "Export clean Markdown, HTML, or print-ready report output with citations and source links.",
    },
  ];

  const getColorClass = (color: string) => {
    switch (color) {
      case "indigo":
        return "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25";
      case "sky":
        return "bg-sky-500/15 text-sky-300 border border-sky-500/25";
      case "emerald":
        return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25";
      case "amber":
        return "bg-amber-500/15 text-amber-300 border border-amber-500/25";
      case "violet":
        return "bg-violet-500/15 text-violet-300 border border-violet-500/25";
      case "rose":
        return "bg-rose-500/15 text-rose-300 border border-rose-500/25";
      default:
        return "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25";
    }
  };

  const getIconBgClass = (color: string) => {
    switch (color) {
      case "indigo":
        return "bg-indigo-500/15 text-indigo-400 border border-indigo-500/25";
      case "sky":
        return "bg-sky-500/15 text-sky-400 border border-sky-500/25";
      case "emerald":
        return "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25";
      case "amber":
        return "bg-amber-500/15 text-amber-400 border border-amber-500/25";
      case "violet":
        return "bg-violet-500/15 text-violet-400 border border-violet-500/25";
      case "rose":
        return "bg-rose-500/15 text-rose-400 border border-rose-500/25";
      default:
        return "bg-indigo-500/15 text-indigo-400 border border-indigo-500/25";
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Unknown date";
    }
  };

  const handleTemplateClick = (template: (typeof PROMPT_TEMPLATES)[0]) => {
    setActiveQuery(template.query);
    start({
      query: template.query,
      max_results: user.prefs.max_results,
      report_length: user.prefs.report_length,
    });
  };

  const filteredTemplates =
    selectedCategory === "all"
      ? PROMPT_TEMPLATES
      : PROMPT_TEMPLATES.filter((t) => t.categoryId === selectedCategory);

  return (
    <div className="flex min-h-0 flex-col">
      {showError && (
        <div
          className="no-print m-6 rounded-xl border border-rose-900/60 bg-rose-950/40 p-4 text-sm text-rose-300"
          role="alert"
        >
          <div className="flex items-start gap-2">
            <span className="mt-0.5 h-4 w-4 shrink-0 font-bold">!</span>
            <span>{showError}</span>
          </div>
        </div>
      )}

      {(isRunning || logs.length > 0) && !result && (
        <AgentProgress steps={steps} logs={logs} />
      )}

      {result && <ReportView result={result} query={activeQuery} />}

      {!isRunning && !result && logs.length === 0 && !showError && (
        <div className="mx-auto w-full max-w-6xl flex-1 px-2 py-8 sm:px-4 sm:py-10">
          {/* Hero Section */}
          <div className="mb-10 text-center">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              Intelligence Platform
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.12]">
              What will you{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-cyan-200 bg-clip-text text-transparent">
                discover today?
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-400 leading-relaxed">
              Ask any strategic question. Our autonomous agent synthesizes live web data, cross-validates sources,
              and delivers a structured intelligence brief with charts, SWOT, and verified citations.
            </p>
          </div>

          {/* 3-Stat Overview Strip */}
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-800/80 bg-slate-900/65 px-5 py-4 transition-colors hover:border-slate-700">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/15 text-indigo-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-white tabular-nums">{historyItems.length}</p>
                <p className="text-xs font-medium text-slate-400">Saved Briefs</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-800/80 bg-slate-900/65 px-5 py-4 transition-colors hover:border-slate-700">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/15 text-sky-400">
                <Database className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-white tabular-nums">{user.prefs.max_results}</p>
                <p className="text-xs font-medium text-slate-400">Default Sources</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-800/80 bg-slate-900/65 px-5 py-4 transition-colors hover:border-slate-700">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/15 text-emerald-400">
                <ZapIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold text-white">Multi-Step</p>
                <p className="text-xs font-medium text-slate-400">Agent Mode</p>
              </div>
            </div>
          </div>

          {/* Search Card */}
          <div className="mb-12">
            <SearchForm
              defaultLength={user.prefs.report_length}
              defaultSources={user.prefs.max_results}
              isRunning={isRunning}
              onSubmit={start}
              onStop={stop}
            />
          </div>

          {/* Curated Research Templates */}
          <section className="mb-12">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-white">
                  Curated Research Templates
                </h2>
                <p className="mt-0.5 text-sm text-slate-400">
                  Start with a structured prompt across key research domains
                </p>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    selectedCategory === cat.id
                      ? getActiveChipColor(cat.color)
                      : getChipColor(cat.color)
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Template Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => {
                const Icon = template.icon;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleTemplateClick(template)}
                    className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/45 hover:bg-slate-900 hover:shadow-lg hover:shadow-black/30"
                  >
                    <div>
                      <div className="mb-3.5 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getColorClass(
                            template.color
                          )}`}
                        >
                          {template.category}
                        </span>
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${getIconBgClass(
                            template.color
                          )}`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>

                      <h3 className="mb-1.5 text-base font-semibold text-white transition-colors group-hover:text-indigo-300">
                        {template.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {template.preview}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3 text-xs font-medium text-slate-400">
                      <span>Launch brief</span>
                      <span className="text-indigo-400 transition-transform duration-200 group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Recent Research Activity */}
          <section>
            {historyItems.length > 0 ? (
              <>
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-white">
                      Recent Research Briefs
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Re-run or inspect your latest generated reports
                    </p>
                  </div>
                  <Link
                    to="/history"
                    className="text-sm font-medium text-indigo-400 transition hover:text-indigo-300"
                  >
                    View all →
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {historyItems.slice(0, 4).map((item) => (
                    <article
                      key={item.id}
                      className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 transition-all duration-200 hover:border-indigo-500/45 hover:bg-slate-900"
                    >
                      <div>
                        <div className="mb-2.5 flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 flex-1 text-sm font-semibold text-white transition-colors group-hover:text-indigo-300">
                            {item.query}
                          </h3>
                          <span
                            title="Sources analyzed"
                            className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-indigo-500/25 bg-indigo-500/15 px-1.5 text-[11px] font-bold text-indigo-300 tabular-nums"
                          >
                            {item.sources_count}
                          </span>
                        </div>
                        <p className="line-clamp-3 text-xs text-slate-400 leading-relaxed">
                          {item.summary || "No summary available"}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3">
                        <span className="text-[11px] text-slate-500">
                          {formatDate(item.created_at)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setActiveQuery(item.query);
                              start({
                                query: item.query,
                                max_results: user.prefs.max_results,
                                report_length: user.prefs.report_length,
                              });
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-500/15 hover:text-indigo-300"
                            title="Re-run research"
                          >
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                              />
                            </svg>
                          </button>
                          <Link
                            to={`/report?historyId=${item.id}`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                            title="Open report"
                          >
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-bold tracking-tight text-white">
                    Research Pipeline Overview
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-400">
                    How the autonomous agent turns a question into a structured brief
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {PIPELINE_STEPS.map((step) => (
                    <div
                      key={step.num}
                      className="rounded-xl border border-slate-800/80 bg-slate-900/75 p-4 transition-colors hover:border-slate-700"
                    >
                      <span className="mb-3 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-500/15 text-xs font-bold text-indigo-300">
                        {step.num}
                      </span>
                      <h3 className="mb-1.5 text-sm font-semibold text-white">{step.title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function ReportPage() {
  const location = useLocation();
  const state = location.state as { result?: ResearchResult; query?: string } | undefined;
  if (!state?.result) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-slate-400">
          No report to display. <span className="text-indigo-400">Run a new research brief.</span>
        </p>
      </div>
    );
  }
  return <ReportView result={state.result} query={state.query} />;
}

export default function App() {
  const { user, loading, bootError, retry } = useAuth();

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#0b1120]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="h-6 w-6 animate-spin" />
          </div>
          <p className="text-sm text-slate-400">Initializing intelligence platform...</p>
        </div>
      </div>
    );

  if (bootError)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b1120] px-6 text-center">
        <Sparkles className="h-10 w-10 text-indigo-600" />
        <p className="max-w-sm text-sm text-slate-400">{bootError}</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Retry
        </button>
      </div>
    );

  if (!user) return <AuthPage />;

  return (
    <DashboardLayout user={user}>
      <Routes>
        <Route path="/" element={<DashboardHome user={user} />} />
        <Route path="/dashboard" element={<DashboardHome user={user} />} />
        <Route path="/history" element={<HistoryView />} />
        <Route path="/settings" element={<SettingsView />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/about" element={<AboutView />} />
        <Route path="/contact" element={<ContactView />} />
      </Routes>
    </DashboardLayout>
  );
}