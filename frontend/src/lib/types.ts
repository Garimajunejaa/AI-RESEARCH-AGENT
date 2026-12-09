export type ReportLength = "short" | "medium" | "long";
export type NodeName = "planner" | "researcher" | "extractor" | "verifier" | "writer";
export type StepState = "pending" | "running" | "done" | "error";

export interface Source { id: number; title: string; url: string; snippet?: string }

export interface ReportData {
  title: string;
  executive_summary: string;
  key_findings: { title: string; detail: string; source_ids: number[] }[];
  comparison: { title: string; columns: string[]; rows: string[][] };
  analysis_title: string;
  analysis: { heading: string; points: string[] }[];
}

export interface ResearchResult {
  report: string;
  report_data?: ReportData | null;
  sources: Source[];
  verified: boolean;
  used_fallback: boolean;
  warnings: string[];
  timestamp: string;
  history_id?: string | null;
}

export interface ResearchRequest { query: string; max_results: number; report_length: ReportLength }

export interface LogEntry {
  id: string;
  type: "status" | "source" | "error" | "complete";
  node?: NodeName;
  message: string;
  url?: string;
  time: string;
}

export interface Prefs { report_length: ReportLength; max_results: number }
export interface User { id: string; email: string; name: string; avatar: string | null; prefs: Prefs; created_at: string }
export interface AuthResponse { token: string; user: User }
export interface HistorySummary { id: string; query: string; created_at: string; summary: string; verified: boolean; sources_count: number }
export interface HistoryDetail { id: string; query: string; created_at: string; result: ResearchResult }

export type StreamEvent =
  | { type: "status"; node: NodeName; state: "running" | "done" | "info"; message: string }
  | { type: "source"; node: NodeName; title: string; url: string }
  | ({ type: "complete" } & ResearchResult)
  | { type: "error"; message: string };
