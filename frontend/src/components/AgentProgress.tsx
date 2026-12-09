import { AlertCircle, Check, CheckCircle2, Globe, Loader2, Sparkles } from "lucide-react";
import { STEPS } from "../hooks/useResearch";
import type { LogEntry } from "../lib/types";

const STEP_LABELS: Record<string, string> = {
  planner: "Planning",
  researcher: "Searching",
  extractor: "Extracting",
  verifier: "Verifying",
  writer: "Synthesizing",
};

const STEP_DESC: Record<string, string> = {
  planner: "Decomposing query into search strategy",
  researcher: "Crawling live web sources",
  extractor: "Pulling structured evidence",
  verifier: "Cross-checking facts across sources",
  writer: "Composing visual intelligence brief",
};

export default function AgentProgress({ steps, logs }: { steps: Record<string, any>; logs: LogEntry[] }) {
  const currentStep = Object.entries(steps).find(([, v]) => v === "running")?.[0];
  const completedCount = Object.values(steps).filter(v => v === "done").length;
  const progress = (completedCount / STEPS.length) * 100;

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-140px)] px-4 py-8">
      <div className="w-full max-w-2xl space-y-6 animate-fade-in-up">
        {/* Progress Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-bold text-indigo-400">
            <Sparkles className="h-3.5 w-3.5 animate-spin" /> Autonomous Agent Running
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {currentStep ? STEP_LABELS[currentStep] : "Initializing..."}
          </h2>
          <p className="text-base text-slate-400 max-w-lg mx-auto">
            {currentStep ? STEP_DESC[currentStep] : "Preparing the research pipeline..."}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-5 shadow-xl shadow-black/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-white">Overall Progress</span>
            <span className="text-sm font-bold text-indigo-400 tabular-nums">{Math.round(progress)}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-400 transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Step Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {STEPS.map(({ node, label }, idx) => {
              const s = steps[node];
              const isCurrent = node === currentStep;
              const isDone = s === "done";
              return (
                <div
                  key={node}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : isCurrent
                      ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shadow-md shadow-indigo-500/20 animate-pulse"
                      : "bg-slate-800/50 text-slate-500 border border-slate-700"
                  }`}
                >
                  {isCurrent ? (
                    <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                  ) : isDone ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <span className="w-3 h-3 text-slate-600">{idx + 1}</span>
                  )}
                  {label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Logs - Collapsible */}
        {logs.length > 0 && (
          <div className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-4 shadow-xl shadow-black/20">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-sky-400" /> Live Agent Telemetry
              </h3>
              <span className="text-xs font-mono text-slate-500 tabular-nums">{logs.length} events</span>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className={`flex items-start gap-2.5 text-sm leading-relaxed transition-colors ${
                    l.type === "error" ? "text-rose-300" : "text-slate-300"
                  }`}
                >
                  {l.type === "error" ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  ) : l.type === "source" ? (
                    <Globe className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  ) : l.type === "complete" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                  )}
                  <span className="flex-1 min-w-0 break-words">
                    {l.url ? (
                      <a href={l.url} target="_blank" rel="noreferrer noopener" className="text-sky-300 hover:underline">
                        {l.message}
                      </a>
                    ) : (
                      l.message
                    )}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-500 font-mono">{l.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
