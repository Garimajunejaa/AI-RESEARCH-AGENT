import { BadgeCheck, Download, History, Loader2, RotateCw, Search, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { HistorySummary } from "../lib/types";

interface Props {
  items: HistorySummary[];
  loading: boolean;
  error: string | null;
  activeId?: string;
  onClose: () => void;
  onSearch: (q: string) => void;
  onSelect: (item: HistorySummary) => void;
  onRerun: (item: HistorySummary) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onExport: () => void;
}

export default function HistorySidebar({ items, loading, error, activeId, onClose, onSearch, onSelect, onRerun, onDelete, onClear, onExport }: Props) {
  const [filter, setFilter] = useState("");
  const first = useRef(true);
  const searchRef = useRef(onSearch);
  searchRef.current = onSearch;

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = window.setTimeout(() => searchRef.current(filter), 300);
    return () => window.clearTimeout(t);
  }, [filter]);

  return (
    <aside className="no-print flex h-full w-full flex-col bg-slate-900 text-slate-100" aria-label="Research history">
      <div className="flex items-center gap-2.5 border-b border-slate-800 px-4 py-3.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
          <History className="h-4 w-4" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">Research Vault</h2>
          <span className="text-[11px] text-slate-400">{items.length} saved intelligence reports</span>
        </div>
        {loading && <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-indigo-400" />}
        <button onClick={onClose} className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden" aria-label="Close history"><X className="h-4 w-4" /></button>
      </div>
      <div className="relative border-b border-slate-800 p-3">
        <Search className="absolute left-5 top-5.5 h-4 w-4 text-slate-400" />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search vault reports..."
          className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      {error && <p className="m-3 rounded-lg bg-rose-950/60 border border-rose-800/60 p-2.5 text-xs text-rose-300">{error}</p>}
      <ul className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {!loading && items.length === 0 && (
          <li className="p-4 text-center text-xs text-slate-500">
            {filter ? "No matching intelligence reports." : "No saved research yet. Generated reports are securely stored here."}
          </li>
        )}
        {items.map((it) => {
          const active = it.id === activeId;
          return (
            <li key={it.id} className={`group relative rounded-xl border transition-all ${active ? "border-indigo-500/50 bg-indigo-950/40 text-white shadow-sm shadow-indigo-950" : "border-slate-800/80 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-800/50"}`}>
              <button onClick={() => onSelect(it)} className="block w-full px-3.5 pt-3 pb-2 text-left">
                <span className="line-clamp-2 text-xs font-semibold text-slate-200 group-hover:text-white">{it.query}</span>
                <span className="mt-1 line-clamp-2 text-[11px] text-slate-400 leading-relaxed">{it.summary}</span>
              </button>
              <div className="flex items-center gap-2 border-t border-slate-800/60 px-3.5 py-2 text-[10px] text-slate-400">
                {it.verified ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                ) : (
                  <span className="text-slate-400">Standard</span>
                )}
                <span>· {it.sources_count} sources</span>
                <div className="ml-auto flex items-center gap-1">
                  <button onClick={() => onRerun(it)} className="flex items-center gap-1 rounded-md bg-indigo-900/60 px-2 py-1 text-indigo-300 hover:bg-indigo-600 hover:text-white transition" title="Re-run research">
                    <RotateCw className="h-3 w-3" /> Re-run
                  </button>
                  <button onClick={() => onDelete(it.id)} className="rounded-md p-1 text-slate-500 hover:bg-rose-950 hover:text-rose-400 transition" aria-label={`Delete ${it.query}`}>
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {items.length > 0 && (
        <div className="flex gap-2 border-t border-slate-800 bg-slate-950 p-3">
          <button onClick={onExport} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition">
            <Download className="h-3.5 w-3.5 text-indigo-400" /> Export JSON
          </button>
          <button onClick={() => { if (window.confirm("Permanently delete ALL saved intelligence reports?")) onClear(); }} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-400 hover:bg-rose-950 hover:text-rose-300 hover:border-rose-900 transition">
            Clear
          </button>
        </div>
      )}
    </aside>
  );
}
