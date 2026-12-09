import { AlertCircle, Camera, Check, Loader2, Trash2, Sparkles, Shield, User as UserIcon } from "lucide-react";
import { useRef, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { resizeToDataUrl } from "../lib/image";
import type { Prefs, ReportLength, User } from "../lib/types";
import Avatar from "./Avatar";

export default function SettingsView() {
  const { user, setUser, logout } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user?.name ?? "");
  const [avatar, setAvatar] = useState<string | null>(user?.avatar ?? null);
  const [prefs, setPrefs] = useState<Prefs>(user?.prefs ?? { report_length: "medium", max_results: 6 });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  if (!user) return null;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try { setAvatar(await resizeToDataUrl(f)); setMsg(null); } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
  };

  const save = async () => {
    if (!name.trim()) return setMsg({ ok: false, text: "Display name cannot be empty." });
    setBusy(true);
    setMsg(null);
    try {
      const body: Record<string, unknown> = { name: name.trim(), prefs };
      if (avatar === null) body.remove_avatar = true;
      else if (avatar !== user.avatar) body.avatar = avatar;
      setUser(await api<User>("/api/me", { method: "PATCH", body }));
      setMsg({ ok: true, text: "Profile saved." });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const changePw = async () => {
    setPwBusy(true);
    setMsg(null);
    try {
      await api("/api/me/password", { method: "POST", body: { current_password: cur, new_password: next } });
      setCur(""); setNext("");
      setMsg({ ok: true, text: "Password updated." });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setPwBusy(false);
    }
  };

  const del = async () => {
    if (!window.confirm("Delete your account and ALL saved research? This cannot be undone.")) return;
    try { await api("/api/me", { method: "DELETE" }); logout(); } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
  };

  const field = "w-full rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";
  const sel = "rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Settings</h1>
            <p className="text-sm text-slate-400">Manage your profile, preferences, and account.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/50 bg-slate-900/40 p-6 space-y-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2"><UserIcon className="h-4 w-4" /> Profile</h2>

          <div className="flex items-center gap-4">
            <Avatar user={{ name, avatar }} size={80} />
            <div className="flex flex-col gap-2">
              <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="hidden" />
              <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-indigo-600/20 hover:text-indigo-300 hover:border-indigo-600/50 transition">
                <Camera className="h-4 w-4" />{avatar ? "Change photo" : "Upload photo"}
              </button>
              {avatar && <button onClick={() => setAvatar(null)} className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-400 hover:bg-rose-950/50 hover:text-rose-400 hover:border-rose-900 transition"><Trash2 className="h-4 w-4" />Remove</button>}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="pn" className="mb-1.5 block text-xs font-medium text-slate-300">Display Name</label>
              <input id="pn" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
              <input value={user.email} readOnly className={`${field} bg-slate-950/50 text-slate-500`} />
            </div>
          </div>

          <button onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60 transition">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800/50 bg-slate-900/40 p-6 space-y-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2"><Sparkles className="h-4 w-4" /> Research Defaults</h2>
          <p className="text-sm text-slate-400">These settings apply to all new research briefs you generate.</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dl" className="mb-1.5 block text-xs font-medium text-slate-300">Report Depth</label>
              <select id="dl" value={prefs.report_length} onChange={(e) => setPrefs({ ...prefs, report_length: e.target.value as ReportLength })} className={sel}>
                <option value="short">Short — Executive Summary Only</option>
                <option value="medium">Medium — Standard Analysis</option>
                <option value="long">Long — Deep Dive with Full SWOT</option>
              </select>
            </div>
            <div>
              <label htmlFor="ds" className="mb-1.5 block text-xs font-medium text-slate-300">Sources to Analyze</label>
              <select id="ds" value={prefs.max_results} onChange={(e) => setPrefs({ ...prefs, max_results: Number(e.target.value) })} className={sel}>
                {[4, 6, 8, 10].map((n) => <option key={n} value={n}>{n} sources</option>)}
              </select>
            </div>
          </div>

          <button onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 py-3 text-xs font-semibold text-slate-300 hover:bg-indigo-600/20 hover:text-indigo-300 hover:border-indigo-600/50 transition">
            Save Defaults
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800/50 bg-slate-900/40 p-6 space-y-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2"><Shield className="h-4 w-4" /> Security</h2>

          <div className="space-y-3">
            <input type="password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" maxLength={72} className={field} />
            <input type="password" placeholder="New password (min 8)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" maxLength={72} className={field} />
            <button onClick={changePw} disabled={pwBusy || !cur || next.length < 8} className="rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-indigo-600/20 hover:text-indigo-300 hover:border-indigo-600/50 disabled:opacity-50 transition">
              {pwBusy ? "Updating..." : "Update Password"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-900/30 bg-rose-950/20 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-rose-300 flex items-center gap-2">Danger Zone</h2>
          <p className="text-sm text-slate-400">Irreversible actions. Proceed with caution.</p>
          <button onClick={del} className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-900/30 bg-rose-950/20 py-3 text-xs font-bold text-rose-400 hover:bg-rose-950/40 hover:border-rose-900/50 transition">
            <Trash2 className="h-4 w-4" /> Delete My Account
          </button>
        </div>

        {msg && (
          <div role="status" className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${msg.ok ? "border-emerald-900/30 bg-emerald-950/30 text-emerald-300" : "border-rose-900/30 bg-rose-950/30 text-rose-300"}`}>
            {msg.ok ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            {msg.text}
          </div>
        )}
      </div>
    </div>
  );
}
