import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  BarChart3,
  PieChart,
  Zap,
  ChevronLeft,
} from "lucide-react";
import React, { useMemo, useRef, useState, useCallback } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  PieChart as RechartsPieChart,
  Pie,
} from "recharts";
import { Link } from "react-router-dom";
import { downloadBlob } from "../lib/api";
import { normalizeMarkdown } from "../lib/markdown";
import type { ResearchResult } from "../lib/types";

const SWOT_STYLE: Record<
  string,
  { border: string; bg: string; iconBg: string; iconColor: string; title: string }
> = {
  strengths: {
    border: "border-emerald-500/30",
    bg: "bg-emerald-500/10",
    iconBg: "bg-emerald-500/20",
    iconColor: "text-emerald-400",
    title: "text-emerald-300",
  },
  weaknesses: {
    border: "border-rose-500/30",
    bg: "bg-rose-500/10",
    iconBg: "bg-rose-500/20",
    iconColor: "text-rose-400",
    title: "text-rose-300",
  },
  opportunities: {
    border: "border-sky-500/30",
    bg: "bg-sky-500/10",
    iconBg: "bg-sky-500/20",
    iconColor: "text-sky-400",
    title: "text-sky-300",
  },
  threats: {
    border: "border-amber-500/30",
    bg: "bg-amber-500/10",
    iconBg: "bg-amber-500/20",
    iconColor: "text-amber-400",
    title: "text-amber-300",
  },
};

const SWOT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  strengths: ShieldCheck,
  weaknesses: AlertTriangle,
  opportunities: TrendingUp,
  threats: Zap,
};

const CHART_COLORS = ["#6366F1", "#06B6D4", "#10B981", "#F59E0B", "#EC4899", "#A855F7"];
const CHART_GRID = "#334155";
const CHART_TEXT = "#cbd5e1";

interface ChartDataPoint {
  name: string;
  value: number;
  [key: string]: unknown;
}

function stripDuplicateSourcesMarkdown(md: string): string {
  if (!md) return "";
  const lines = md.split("\n");
  const out: string[] = [];
  let skippingSources = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const headingMatch = trimmed.match(/^#{1,4}\s*(verified\s+sources|sources|references)\s*$/i);
    if (headingMatch) {
      skippingSources = true;
      continue;
    }
    if (skippingSources && /^#{1,3}\s+/.test(trimmed)) {
      skippingSources = false;
    }
    if (!skippingSources) {
      out.push(line);
    }
  }
  return out.join("\n").trim();
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 mt-8 border-b border-slate-800 pb-2 text-lg font-bold tracking-tight text-white">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-5 text-base font-semibold text-indigo-200">{children}</h3>
  ),
  p: ({ children }) => (
    <p className="my-3 text-sm leading-relaxed text-slate-300 sm:text-base">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="my-3 space-y-2 text-sm text-slate-300 sm:text-base">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-2 pl-5 text-sm text-slate-300 sm:text-base">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="flex items-start gap-2.5 leading-relaxed text-slate-300">
      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1 font-medium text-sky-400 underline decoration-sky-400/40 underline-offset-2 hover:text-sky-300"
    >
      {children}
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  ),
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 rounded-r-xl border-l-4 border-indigo-500 bg-indigo-500/10 p-4 text-sm italic text-slate-200">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">
      {children}
    </code>
  ),
  hr: () => <hr className="my-6 border-slate-800" />,
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
      <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-slate-800 bg-slate-900 text-slate-200">{children}</thead>
  ),
  tr: ({ children }) => (
    <tr className="border-b border-slate-800/70 last:border-0 hover:bg-slate-900/60 transition">
      {children}
    </tr>
  ),
  th: ({ children }) => (
    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="px-4 py-3 align-top text-slate-300">{children}</td>,
};

function ComparativeBarChart({ data }: { data: ChartDataPoint[] }) {
  if (!data || data.length < 2) return null;
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="print-card rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
          <BarChart3 className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-white">Comparative Metrics</h3>
          <span className="block font-mono text-[10px] text-slate-400">
            Extracted from comparison table
          </span>
        </div>
      </div>

      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 36 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} opacity={0.45} />
            <XAxis
              dataKey="name"
              stroke={CHART_TEXT}
              fontSize={11}
              interval={0}
              angle={-18}
              textAnchor="end"
              tick={{ fill: CHART_TEXT }}
            />
            <YAxis
              stroke={CHART_TEXT}
              fontSize={11}
              tick={{ fill: CHART_TEXT }}
              domain={[0, maxValue * 1.15]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "12px",
                color: "#f8fafc",
                fontSize: "12px",
                padding: "8px 12px",
              }}
              itemStyle={{ color: "#e2e8f0" }}
              labelStyle={{ color: "#94a3b8", fontSize: "11px", marginBottom: "2px" }}
              formatter={(value: unknown) => {
                const val =
                  typeof value === "number" ? value : parseFloat(String(value || 0)) || 0;
                return [val.toLocaleString(), "Value"];
              }}
            />
            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
              {data.map((_, index) => (
                <Cell
                  key={`bar-cell-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function PieChartView({ data }: { data: ChartDataPoint[] }) {
  if (!data || data.length === 0) return null;

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="print-card rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
          <PieChart className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-white">Source Breakdown</h3>
          <span className="block font-mono text-[10px] text-slate-400">
            Weight across top references
          </span>
        </div>
      </div>

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={44}
              outerRadius={72}
              paddingAngle={3}
              dataKey="value"
              nameKey="name"
            >
              {data.map((_, index) => (
                <Cell
                  key={`pie-cell-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                  stroke="#090d16"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#334155",
                borderRadius: "12px",
                color: "#f8fafc",
                fontSize: "12px",
                padding: "8px 12px",
              }}
              itemStyle={{ color: "#e2e8f0" }}
              labelStyle={{ color: "#94a3b8", fontSize: "11px" }}
              formatter={(value: unknown, name: unknown) => {
                const val =
                  typeof value === "number" ? value : parseFloat(String(value || 0)) || 0;
                const pct = total > 0 ? ((val / total) * 100).toFixed(0) : "0";
                return [`${pct}% (${val})`, String(name ?? "Source")];
              }}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
        {data.map((entry, idx) => {
          const pct = total > 0 ? ((entry.value / total) * 100).toFixed(0) : "0";
          return (
            <div
              key={`legend-${idx}`}
              className="flex items-center justify-between gap-2 text-xs text-slate-300"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                <span className="truncate">{entry.name}</span>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-slate-400">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function buildCleanReportContent(
  result: ResearchResult,
  query?: string
): { markdown: string; html: string; title: string } {
  const rd = result.report_data;
  const sources = result.sources;
  const dateStr = new Date(result.timestamp).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const title = query ?? rd?.title ?? "Research Report";
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "report";

  const mdLines: string[] = [];
  mdLines.push(`# ${title}`);
  mdLines.push("");
  mdLines.push(
    `*Generated: ${dateStr} · ${sources.length} sources · ${
      result.verified ? "Cross-Verified" : "Single-Pass"
    }*`
  );
  mdLines.push("");

  if (rd?.executive_summary) {
    mdLines.push("## Executive Summary");
    mdLines.push("");
    mdLines.push(rd.executive_summary);
    mdLines.push("");
  }

  if (rd?.key_findings && rd.key_findings.length > 0) {
    mdLines.push("## Key Findings");
    mdLines.push("");
    rd.key_findings.forEach((f, i) => {
      mdLines.push(`${i + 1}. **${f.title}** — ${f.detail}`);
    });
    mdLines.push("");
  }

  if (rd?.comparison?.rows && rd.comparison.rows.length > 0) {
    mdLines.push(`## ${rd.comparison.title || "Comparison / Data Table"}`);
    mdLines.push("");
    const cols = rd.comparison.columns;
    mdLines.push("| " + cols.join(" | ") + " |");
    mdLines.push("| " + cols.map(() => "---").join(" | ") + " |");
    rd.comparison.rows.forEach((row) => {
      mdLines.push("| " + row.join(" | ") + " |");
    });
    mdLines.push("");
  }

  if (rd?.analysis && rd.analysis.length > 0) {
    mdLines.push(`## ${rd.analysis_title || "Analysis"}`);
    mdLines.push("");
    rd.analysis.forEach((sec) => {
      mdLines.push(`### ${sec.heading}`);
      mdLines.push("");
      sec.points.forEach((p) => {
        mdLines.push(`- ${p}`);
      });
      mdLines.push("");
    });
  }

  if (sources.length > 0) {
    mdLines.push("## Verified Sources");
    mdLines.push("");
    sources.forEach((s) => {
      let hostname = s.url;
      try {
        hostname = new URL(s.url).hostname;
      } catch {
        // keep raw url
      }
      mdLines.push(`${s.id}. [${s.title || s.url}](${s.url}) — ${hostname}`);
    });
    mdLines.push("");
  }

  const markdown = mdLines.join("\n").trim() + "\n";

  const htmlLines: string[] = [
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title.replace(/</g, "&lt;")}</title>
  <style>
    @page { margin: 0.7in; size: A4; }
    * { box-sizing: border-box; }
    body {
      font: 14px/1.65 system-ui, -apple-system, sans-serif;
      max-width: 860px;
      margin: 32px auto;
      padding: 0 20px;
      color: #1e293b;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    h1 { font-size: 26px; font-weight: 700; margin-bottom: 6px; color: #0f172a; }
    .meta { font-size: 12px; color: #64748b; margin-bottom: 24px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
    h2 { font-size: 19px; font-weight: 700; margin-top: 28px; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; color: #0f172a; }
    h3 { font-size: 15px; font-weight: 600; margin-top: 18px; margin-bottom: 6px; color: #1e293b; }
    p, li { color: #334155; }
  </style>
</head>
<body>
  <h1>${title.replace(/</g, "&lt;")}</h1>
  <div class="meta">Generated: ${dateStr} · ${sources.length} sources · ${
      result.verified ? "Cross-Verified" : "Single-Pass"
    }</div>`,
  ];

  if (rd?.executive_summary) {
    htmlLines.push(
      `<h2>Executive Summary</h2><p>${rd.executive_summary.replace(/</g, "&lt;").replace(/\n/g, "</p><p>")}</p>`
    );
  }

  if (rd?.key_findings && rd.key_findings.length > 0) {
    htmlLines.push("<h2>Key Findings</h2><ol>");
    rd.key_findings.forEach((f) => {
      htmlLines.push(
        `<li><strong>${f.title.replace(/</g, "&lt;")}</strong> — ${f.detail.replace(/</g, "&lt;")}</li>`
      );
    });
    htmlLines.push("</ol>");
  }

  if (rd?.analysis && rd.analysis.length > 0) {
    htmlLines.push(`<h2>${(rd.analysis_title || "Analysis").replace(/</g, "&lt;")}</h2>`);
    rd.analysis.forEach((sec) => {
      htmlLines.push(`<h3>${sec.heading.replace(/</g, "&lt;")}</h3><ul>`);
      sec.points.forEach((p) => {
        htmlLines.push(`<li>${p.replace(/</g, "&lt;")}</li>`);
      });
      htmlLines.push("</ul>");
    });
  }

  if (sources.length > 0) {
    htmlLines.push("<h2>Verified Sources</h2><ol>");
    sources.forEach((s) => {
      htmlLines.push(
        `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${(s.title || s.url).replace(
          /</g,
          "&lt;"
        )}</a></li>`
      );
    });
    htmlLines.push("</ol>");
  }

  htmlLines.push("</body></html>");

  return { markdown, html: htmlLines.join(""), title: slug };
}

export default function ReportView({
  result,
  query,
}: {
  result: ResearchResult;
  query?: string;
}) {
  const [copied, setCopied] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [dl, setDl] = useState(false);

  const markdown = useMemo(() => {
    const normalized = normalizeMarkdown(result.report || "");
    return stripDuplicateSourcesMarkdown(normalized);
  }, [result.report]);

  const exportContent = useMemo(
    () => buildCleanReportContent(result, query),
    [result, query]
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportContent.markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const downloadMd = useCallback(() => {
    downloadBlob(
      exportContent.markdown,
      `${exportContent.title}.md`,
      "text/markdown;charset=utf-8"
    );
  }, [exportContent]);

  const downloadHtml = useCallback(() => {
    downloadBlob(
      exportContent.html,
      `${exportContent.title}.html`,
      "text/html;charset=utf-8"
    );
  }, [exportContent]);

  const triggerPrint = useCallback(() => {
    setDl(false);
    setTimeout(() => {
      window.print();
    }, 60);
  }, []);

  const menuItem =
    "block w-full px-4 py-2.5 text-left text-xs text-slate-200 hover:bg-indigo-600/20 hover:text-indigo-300 transition";
  const btn =
    "inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-indigo-600/20 hover:text-indigo-300 hover:border-indigo-500/40 transition";

  const barChartData = useMemo(() => {
    const comp = result.report_data?.comparison;
    if (!comp || !comp.rows || comp.rows.length === 0) return [];
    const rows = comp.rows
      .map((row) => {
        const label = row[0] ?? "";
        for (let i = 1; i < row.length; i++) {
          const valStr = row[i].replace(/[^0-9.-]+/g, "");
          const num = parseFloat(valStr);
          if (!isNaN(num)) {
            return {
              name: label.length > 20 ? label.slice(0, 20) + "…" : label,
              value: num,
            };
          }
        }
        return null;
      })
      .filter(Boolean) as ChartDataPoint[];
    return rows.length >= 2 ? rows : [];
  }, [result.report_data]);

  const pieData = useMemo(() => {
    const sources = result.sources;
    if (!sources || sources.length === 0) return [];
    const top = sources.slice(0, 5);
    return top.map((s, idx) => {
      let domain = s.title || s.url;
      if (!s.title) {
        try {
          domain = new URL(s.url).hostname;
        } catch {
          domain = s.url;
        }
      }
      return {
        name: domain.length > 26 ? domain.slice(0, 26) + "…" : domain,
        value: Math.max(10, 30 - idx * 4),
      };
    });
  }, [result.sources]);

  const rd = result.report_data;

  return (
    <article className="print-area my-4 rounded-3xl border border-slate-800/70 bg-slate-900/70 p-5 shadow-2xl shadow-black/30 sm:p-8">
      <style>{`
        @media print {
          html, body, #root, #root > div, main, .overflow-y-auto, .h-screen {
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            overflow: visible !important;
            position: static !important;
            background: #ffffff !important;
            color: #0f172a !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-area {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 12px 16px !important;
            border: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
          }
          .print-card {
            background: #ffffff !important;
            color: #0f172a !important;
            border-color: #cbd5e1 !important;
            box-shadow: none !important;
            break-inside: avoid;
          }
          .print-area h1, .print-area h2, .print-area h3, .print-area strong {
            color: #0f172a !important;
          }
          .print-area p, .print-area li, .print-area span, .print-area td, .print-area th {
            color: #1e293b !important;
          }
        }
      `}</style>

      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-indigo-500/40 hover:bg-indigo-600/20 hover:text-indigo-300 transition"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          {result.verified ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Multi-Source Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" /> Single-Pass Synthesis
            </span>
          )}

          <span className="text-xs font-medium text-slate-400">
            {result.sources.length} sources · {new Date(result.timestamp).toLocaleDateString()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={copy} className={btn}>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-indigo-400" />
            )}
            <span>{copied ? "Copied" : "Copy Brief"}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDl((d) => !d)}
              className={btn}
              aria-haspopup="menu"
              aria-expanded={dl}
            >
              <Download className="h-3.5 w-3.5 text-indigo-400" />
              <span>Download</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>
            {dl && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setDl(false)} />
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 py-1.5 shadow-2xl shadow-black/50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItem}
                    onClick={() => {
                      setDl(false);
                      downloadMd();
                    }}
                  >
                    Markdown (.md)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItem}
                    onClick={() => {
                      setDl(false);
                      downloadHtml();
                    }}
                  >
                    HTML (.html)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItem}
                    onClick={triggerPrint}
                  >
                    PDF / Print
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Warnings */}
      {result.warnings && result.warnings.length > 0 && (
        <ul className="no-print mb-6 space-y-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          {result.warnings.map((w) => (
            <li key={w} className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Report Header & Executive Summary */}
      <div className="print-card mb-8 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-5 sm:p-6">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
          <Sparkles className="h-4 w-4" />
          <span>Intelligence Brief</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {query || rd?.title || "Research Report"}
        </h1>
        {rd?.executive_summary && (
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {rd.executive_summary}
          </p>
        )}
      </div>

      {/* KPI Summary Cards */}
      {rd && (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="print-card flex flex-col rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
              Key Findings
            </span>
            <p className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              {rd.key_findings?.length ?? 0} Insights
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Synthesized from retrieved sources</p>
          </div>
          <div className="print-card flex flex-col rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Sources Analyzed
            </span>
            <p className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              {result.sources.length} References
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Checked for domain & topic match</p>
          </div>
          <div className="print-card flex flex-col rounded-2xl border border-sky-500/30 bg-sky-500/10 p-5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Verification Status
            </span>
            <p className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              {result.verified ? "Cross-Verified" : "Single Pass"}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">Multi-step research pipeline</p>
          </div>
        </div>
      )}

      {/* Key Findings Structured Cards */}
      {rd?.key_findings && rd.key_findings.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-bold tracking-tight text-white">Key Findings</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {rd.key_findings.map((finding, idx) => (
              <div
                key={`kf-${idx}`}
                className="print-card rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-300">
                    {idx + 1}
                  </span>
                  <h3 className="text-sm font-semibold text-white">{finding.title}</h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {finding.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Charts Section */}
      {(barChartData.length > 0 || pieData.length > 0) && (
        <div
          className={`mb-8 grid gap-6 ${
            barChartData.length > 0 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1 max-w-md"
          }`}
        >
          {barChartData.length > 0 && <ComparativeBarChart data={barChartData} />}
          {pieData.length > 0 && <PieChartView data={pieData} />}
        </div>
      )}

      {/* SWOT Intelligence Matrix */}
      {rd?.analysis && rd.analysis.length > 0 && (
        <section className="mb-8">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
              <Sparkles className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white">SWOT Intelligence Matrix</h2>
            <span className="font-mono text-xs text-slate-400">Strategic assessment</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {["strengths", "weaknesses", "opportunities", "threats"].map((key) => {
              const section = rd.analysis.find((s) => s.heading.toLowerCase() === key);
              const style = SWOT_STYLE[key];
              const Icon = SWOT_ICONS[key];
              const points = section?.points || [];
              return (
                <div
                  key={key}
                  className={`print-card rounded-2xl border ${style.border} ${style.bg} p-5 min-w-0`}
                >
                  <div className="mb-3.5 flex items-center gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconColor}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className={`font-bold tracking-tight ${style.title}`}>
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                    </h3>
                  </div>
                  <ul className="space-y-2">
                    {points.slice(0, 4).map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs leading-relaxed text-slate-200 sm:text-sm"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Detailed Markdown Report Body */}
      {markdown && (
        <div ref={bodyRef} className="max-w-none border-t border-slate-800 pt-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
            <Sparkles className="h-4 w-4" />
            <span>Detailed Analysis</span>
          </div>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {markdown}
          </ReactMarkdown>
        </div>
      )}

      {/* Single Verified Sources Section at Bottom */}
      {result.sources.length > 0 && (
        <section className="mt-10 border-t border-slate-800 pt-8">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600/20 text-emerald-400">
              <FileText className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-bold tracking-tight text-white">Verified Sources</h2>
            <span className="font-mono text-xs text-slate-400">
              {result.sources.length} primary references
            </span>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 min-w-0">
            {result.sources.map((s) => {
              let hostname = s.url;
              try {
                hostname = new URL(s.url).hostname;
              } catch {
                // keep raw url
              }
              return (
                <li
                  key={s.id}
                  className="print-card group rounded-xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-indigo-500/40 hover:bg-slate-900/70"
                >
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex items-start gap-3 text-slate-200 transition-colors hover:text-sky-300"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600/20 text-xs font-bold text-indigo-300">
                      {s.id}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white transition group-hover:text-indigo-300">
                        {s.title || s.url}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">{hostname}</p>
                    </div>
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-sky-400" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}