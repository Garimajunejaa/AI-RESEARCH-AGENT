import { useCallback, useRef, useState } from "react";
import { streamResearch } from "../lib/api";
import type { LogEntry, NodeName, ResearchRequest, ResearchResult, StepState, StreamEvent } from "../lib/types";

export const STEPS: { node: NodeName; label: string }[] = [
  { node: "planner", label: "Plan" },
  { node: "researcher", label: "Search" },
  { node: "extractor", label: "Extract" },
  { node: "verifier", label: "Verify" },
  { node: "writer", label: "Write" },
];

const idleSteps = (): Record<NodeName, StepState> => ({
  planner: "pending", researcher: "pending", extractor: "pending", verifier: "pending", writer: "pending",
});

let counter = 0;
const entry = (e: Omit<LogEntry, "id" | "time">): LogEntry => ({ ...e, id: `${Date.now()}-${counter++}`, time: new Date().toLocaleTimeString() });

export function useResearch(onComplete: (query: string, result: ResearchResult) => void) {
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<Record<NodeName, StepState>>(idleSteps);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const addLog = (e: Omit<LogEntry, "id" | "time">) => setLogs((l) => [...l, entry(e)]);

  const run = useCallback(
    async (req: ResearchRequest) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsRunning(true);
      setSteps(idleSteps());
      setLogs([]);
      setResult(null);
      setError(null);

      let gotEvent = false;
      const wakeTimer = window.setTimeout(() => {
        if (!gotEvent) addLog({ type: "status", message: "Waking up the server — free hosting can take up to a minute on first request…" });
      }, 5000);

      const handle = (e: StreamEvent) => {
        gotEvent = true;
        switch (e.type) {
          case "status":
            if (e.state === "info") addLog({ type: "status", node: e.node, message: e.message });
            else setSteps((s) => ({ ...s, [e.node]: e.state === "running" ? "running" : "done" }));
            break;
          case "source":
            addLog({ type: "source", node: e.node, message: e.title, url: e.url });
            break;
          case "complete": {
            const { type: _t, ...res } = e;
            void _t;
            setResult(res);
            addLog({ type: "complete", message: "Research complete" });
            onComplete(req.query, res);
            break;
          }
          case "error":
            setError(e.message);
            addLog({ type: "error", message: e.message });
            break;
        }
      };

      try {
        await streamResearch(req, handle, controller.signal);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          const msg = (err as Error).message || "Something went wrong.";
          setError(msg);
          addLog({ type: "error", message: msg });
          setSteps((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === "running" ? "error" : v])) as Record<NodeName, StepState>);
        }
      } finally {
        window.clearTimeout(wakeTimer);
        if (abortRef.current === controller) setIsRunning(false);
      }
    },
    [onComplete],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
    setSteps(idleSteps());
  }, []);

  const show = useCallback((r: ResearchResult) => {
    abortRef.current?.abort();
    setIsRunning(false);
    setError(null);
    setLogs([]);
    setSteps(idleSteps());
    setResult(r);
  }, []);

  return { isRunning, steps, logs, result, error, run, stop, show };
}
