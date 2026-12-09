import { ArrowRight, Search, Sparkles, TrendingUp, Zap } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import type { ReportLength, ResearchRequest } from "../lib/types";

const STARTERS = [
  { title: "AI in 2026", desc: "Generative AI market landscape", icon: Sparkles, color: "bg-indigo-600", query: "Generative AI market landscape and competitive dynamics 2026" },
  { title: "Quantum Computing", desc: "Breakthroughs & commercialization", icon: Zap, color: "bg-sky-600", query: "Quantum computing commercialization timeline and key players" },
  { title: "Renewable Tech", desc: "Energy storage & grid innovation", icon: TrendingUp, color: "bg-emerald-600", query: "Next-gen energy storage technology and grid integration" },
] as const;

interface Props {
  defaultLength: ReportLength;
  defaultSources: number;
  isRunning: boolean;
  onSubmit: (req: ResearchRequest) => void;
  onStop: () => void;
}

export default function SearchForm({ defaultLength, defaultSources, isRunning, onSubmit, onStop }: Props) {
  const location = useLocation();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [query, setQuery] = useState("");
  const [length, setLength] = useState<ReportLength>(defaultLength);
  const [maxResults, setMaxResults] = useState(defaultSources);

  // Check for rerun from history
  useEffect(() => {
    const state = location.state as { rerun?: string; maxResults?: number; length?: ReportLength } | undefined;
    if (state?.rerun) {
      setQuery(state.rerun);
      if (state.maxResults) setMaxResults(state.maxResults);
      if (state.length) setLength(state.length);
      inputRef.current?.focus();
    }
  }, [location.state]);

  const valid = query.trim().length >= 3;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (valid && !isRunning) {
      onSubmit({ query: query.trim(), max_results: maxResults, report_length: length });
    }
  };

  const handleStarterClick = (q: string) => {
    setQuery(q);
    onSubmit({ query: q, max_results: maxResults, report_length: length });
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      {/* Search Card */}
      <form onSubmit={submit} className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-6 shadow-2xl shadow-black/30 transition-all duration-300 focus-within:border-indigo-500/30 focus-within:shadow-[0_0_0_1px_rgba(99,102,241,0.2)]">
        <div className="relative">
          <textarea
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) submit(e); }}
            rows={2}
            maxLength={500}
            placeholder="e.g. Competitive landscape of AI code assistants in 2026..."
            className="w-full min-h-[96px] sm:min-h-[112px] resize-none rounded-xl border border-slate-800 bg-slate-950/80 px-5 py-4 text-base text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            autoFocus
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-[11px] text-slate-500">
            {query.length}/500
          </div>
        </div>

        {/* Options Row */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="len" className="text-xs font-medium text-slate-400">Depth</label>
            <select
              id="len"
              value={length}
              onChange={(e) => setLength(e.target.value as ReportLength)}
              className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="src" className="text-xs font-medium text-slate-400">Sources</label>
            <select
              id="src"
              value={maxResults}
              onChange={(e) => setMaxResults(Number(e.target.value))}
              className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            >
              {[4, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isRunning ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500 transition"
              >
                Stop Agent
              </button>
            ) : (
              <button
                type="submit"
                disabled={!valid}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <Search className="h-4 w-4" /> Run Intelligence Brief
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Starter Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {STARTERS.map(({ title, desc, icon: Icon, color, query: q }) => (
          <button
            key={title}
            type="button"
            onClick={() => handleStarterClick(q)}
            disabled={isRunning}
            className="group relative rounded-2xl border border-slate-800/50 bg-slate-900/60 p-5 text-left transition-all duration-300 hover:border-indigo-500/50 hover:bg-slate-900/80 hover:shadow-lg hover:shadow-indigo-500/10 disabled:opacity-50"
          >
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color} text-white mb-4 group-hover:scale-105 transition-transform`}>
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-white group-hover:text-indigo-300 transition">{title}</h3>
            <p className="mt-1 text-xs text-slate-400">{desc}</p>
            <div className="mt-4 pt-3 border-t border-slate-800/30 flex items-center justify-between text-[11px] text-slate-500">
              <span>Click to launch</span>
              <ArrowRight className="h-3.5 w-3.5 text-indigo-400 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500">
        Free hosting may take up to 60 seconds on first request. Your reports are saved automatically.
      </p>
    </div>
  );
}