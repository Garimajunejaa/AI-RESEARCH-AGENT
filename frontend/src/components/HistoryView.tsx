import { BadgeCheck, Loader2, RotateCw, Search, Trash2, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { HistorySummary } from "../lib/types";
import { useHistory } from "../hooks/useHistory";
import { useAuth } from "../lib/auth";

export default function HistoryView() {
  const { user } = useAuth();
  const history = useHistory();
  const { load } = history;
  const navigate = useNavigate();

  const [filter, setFilter] = useState("");
  const first = useRef(true);
  const searchRef = useRef(history.load);
  searchRef.current = history.load;

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = window.setTimeout(() => searchRef.current(filter), 300);
    return () => window.clearTimeout(t);
  }, [filter]);

  const open = async (it: HistorySummary) => {
    try {
      const d = await history.open(it.id);
      navigate("/report", { state: { result: d.result, query: it.query } });
    } catch (e) {
      console.error(e);
    }
  };

  const rerun = (it: HistorySummary) => {
    navigate("/", { state: { rerun: it.query, maxResults: user?.prefs.max_results, length: user?.prefs.report_length } });
  };

  const guard = async (fn: () => Promise<void>) => {
    try { await fn(); } catch (e) { console.error(e); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Research History</h1>
            <p className="mt-1 text-sm text-slate-400">All your saved intelligence reports in one place.</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-500" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search reports by query, summary, or source..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900/80 pl-12 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {history.loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <span className="ml-3 text-sm text-slate-400">Loading vault...</span>
          </div>
        )}

        {!history.loading && history.items.length === 0 && (
          <div className="text-center py-16 rounded-2xl border border-slate-800/50 bg-slate-900/40">
            <Sparkles className="mx-auto h-12 w-12 text-indigo-500/60 mb-4" />
            <h3 className="text-lg font-semibold text-white">No saved research yet</h3>
            <p className="mt-1 text-sm text-slate-400">Run your first intelligence brief to populate your vault.</p>
            <Link to="/" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition">
              <Sparkles className="h-4 w-4" /> New Research
            </Link>
          </div>
        )}

        {!history.loading && history.items.length > 0 && (
          <>
            <div className="flex items-center justify-between text-sm text-slate-400">
              <span>{history.items.length} report{history.items.length !== 1 ? "s" : ""}</span>
              <button
                onClick={() => { if (window.confirm("Permanently delete ALL saved intelligence reports?")) guard(history.clear); }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-rose-950/50 hover:text-rose-400 hover:border-rose-900 transition"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear All
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.items.map((it) => (
                <article
                  key={it.id}
                  className="group relative rounded-2xl border border-slate-800/50 bg-slate-900/60 p-5 shadow-sm hover:border-indigo-500/50 hover:bg-slate-900/80 transition-all duration-300 min-w-0"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold text-white line-clamp-2 group-hover:text-indigo-300 transition">{it.query}</h3>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400 text-[11px] font-bold">
                      {it.sources_count}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">{it.summary || "No summary available"}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/30">
                    <div className="flex items-center gap-2">
                      {it.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500">
                        {new Date(it.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => rerun(it)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-600/20 hover:text-indigo-400 transition"
                        title="Re-run research"
                      >
                        <RotateCw className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => guard(async () => { await history.remove(it.id); })}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-950/50 hover:text-rose-400 transition"
                        title="Delete report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => open(it)}
                    className="mt-4 w-full rounded-xl bg-slate-800/50 py-2.5 text-xs font-semibold text-slate-300 hover:bg-indigo-600/20 hover:text-indigo-300 transition"
                  >
                    Open Report
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
