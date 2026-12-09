import { Sparkles } from "lucide-react";
import { ChevronRight, PenLine, Search, ShieldCheck, FileText, Download } from "lucide-react";

const FEATURES = [
  {
    icon: Search,
    title: "Live Web Research",
    desc: "Autonomous multi-step research agent crawls live web sources, extracts evidence, and synthesizes intelligence briefs.",
  },
  {
    icon: ShieldCheck,
    title: "Cross-Verified",
    desc: "Every key finding is cross-checked across multiple independent sources for credibility and accuracy.",
  },
  {
    icon: FileText,
    title: "Visual Analytics",
    desc: "Interactive bar charts, radar charts, distribution charts, and a 2x2 SWOT matrix turn findings into insights.",
  },
  {
    icon: Download,
    title: "One-Click Export",
    desc: "Download reports as Markdown, HTML, or print-friendly PDF with full citations and sources.",
  },
];

const STEPS = [
  { icon: PenLine, title: "Plan", desc: "Decompose the research question into a multi-faceted search strategy." },
  { icon: Search, title: "Search", desc: "Crawl live web sources and gather primary evidence." },
  { icon: ChevronRight, title: "Extract", desc: "Pull structured evidence from verified sources." },
  { icon: ShieldCheck, title: "Verify", desc: "Cross-check facts across multiple independent sources." },
  { icon: Sparkles, title: "Synthesize", desc: "Compose a rich analyst brief with charts, SWOT, and citations." },
];

export default function AboutView() {
  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Hero Header */}
        <section className="rounded-2xl border border-slate-800/50 bg-gradient-to-br from-indigo-600/20 to-slate-900/40 p-8 sm:p-12 text-center shadow-lg shadow-indigo-900/20">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-indigo-600 shadow-lg mx-auto mb-6">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            AI Research Agent
          </h1>
          <p className="mt-4 text-slate-300 leading-relaxed max-w-lg mx-auto text-base sm:text-lg">
            An autonomous intelligence platform that transforms any research question into a verified, visual analyst brief—
            with live web synthesis, multi-source citations, charts, SWOT analysis, and one-click export.
          </p>
        </section>

        {/* How It Works */}
        <section>
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/20">
              <Sparkles className="h-4 w-4 text-indigo-400" />
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white">How It Works</h2>
            <span className="text-xs text-slate-500 font-mono">Autonomous Agent Pipeline</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 items-stretch">
            {STEPS.map(({ icon: Icon, title, desc }, idx) => (
              <div
                key={title}
                className={`relative rounded-2xl border border-slate-800/50 bg-slate-900/60 p-5 pt-10 transition-all duration-300 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-black/30 ${idx === 0 ? "border-indigo-500/30" : ""}`}
              >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg">
                  <Icon className="h-3 w-3" />
                </div>
                <span className="absolute inset-x-0 -top-0.5 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />
                <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities */}
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-800/50 bg-slate-900/60 p-5 transition-all duration-300 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-black/30 min-w-0"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-400 mb-4">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-800/30 pt-8">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/20">
              <Sparkles className="h-4 w-4 text-indigo-400" />
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white">FAQ</h2>
          </div>
          <div className="space-y-2">
            {[
              { q: "What topics can I research?", a: "Any topic—business, science, technology, society, relationships, health, culture, and more. The agent adapts its strategy to the subject." },
              { q: "How are sources verified?", a: "Cross-domain corroboration: the agent pulls from multiple independent sources and flags claims that lack corroboration." },
              { q: "Can I export my reports?", a: "Yes. Export as Markdown (.md), formatted HTML (.html), or print-ready PDF directly from any report view." },
              { q: "Is my data private?", a: "Yes. All research and history are stored in your user-scoped SQLite database and are only accessible to your authenticated account." },
            ].map(({ q, a }) => (
              <div key={q} className="rounded-xl border border-slate-800/50 bg-slate-900/60 p-4">
                <h4 className="text-xs font-semibold text-slate-300 mb-2">{q}</h4>
                <p className="text-sm text-slate-400 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
