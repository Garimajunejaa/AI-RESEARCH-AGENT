import { useCallback, useState } from "react";
import { api, downloadBlob } from "../lib/api";
import type { HistoryDetail, HistorySummary } from "../lib/types";

export function useHistory() {
  const [items, setItems] = useState<HistorySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (q = "") => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api<HistorySummary[]>(`/api/history${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const open = useCallback((id: string) => api<HistoryDetail>(`/api/history/${id}`), []);

  const remove = useCallback(async (id: string) => {
    await api(`/api/history/${id}`, { method: "DELETE" });
    setItems((l) => l.filter((x) => x.id !== id));
  }, []);

  const clear = useCallback(async () => {
    await api("/api/history", { method: "DELETE" });
    setItems([]);
  }, []);

  const add = useCallback((s: HistorySummary) => setItems((l) => [s, ...l.filter((x) => x.id !== s.id)]), []);

  const exportAll = useCallback(async () => {
    const data = await api<HistoryDetail[]>("/api/history/export");
    downloadBlob(JSON.stringify(data, null, 2), "research-history.json", "application/json");
  }, []);

  return { items, loading, error, load, open, remove, clear, add, exportAll };
}
