import { AlertCircle, Camera, Check, Loader2, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { resizeToDataUrl } from "../lib/image";
import type { Prefs, ReportLength, User } from "../lib/types";
import Avatar from "./Avatar";

export default function ProfileModal({ onClose }: { onClose: () => void }) {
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

  const field = "w-full rounded-xl border border-slate-300 px-3 py-2 text-base outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";
  const sel = "rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm";

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Profile and settings">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center"><h2 className="text-lg font-semibold text-slate-900">Profile &amp; settings</h2>
          <button onClick={onClose} className="ml-auto rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button></div>

        <div className="flex items-center gap-4">
          <Avatar user={{ name, avatar }} size={72} />
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="hidden" />
            <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"><Camera className="h-4 w-4" />{avatar ? "Change photo" : "Upload photo"}</button>
            {avatar && <button onClick={() => setAvatar(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"><Trash2 className="h-4 w-4" />Remove</button>}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div><label htmlFor="pn" className="mb-1 block text-sm font-medium text-slate-700">Display name</label><input id="pn" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} /></div>
          <div><label className="mb-1 block text-sm font-medium text-slate-700">Email</label><input value={user.email} readOnly className={`${field} bg-slate-50 text-slate-500`} /></div>
          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-medium text-slate-700">Research defaults</legend>
            <div className="flex flex-wrap gap-4">
              <div><label htmlFor="dl" className="mb-1 block text-xs text-slate-500">Report depth</label>
                <select id="dl" value={prefs.report_length} onChange={(e) => setPrefs({ ...prefs, report_length: e.target.value as ReportLength })} className={sel}>
                  <option value="short">Short</option><option value="medium">Medium</option><option value="long">Long</option></select></div>
              <div><label htmlFor="ds" className="mb-1 block text-xs text-slate-500">Number of sources</label>
                <select id="ds" value={prefs.max_results} onChange={(e) => setPrefs({ ...prefs, max_results: Number(e.target.value) })} className={sel}>
                  {[4, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
            </div>
          </fieldset>
          <button onClick={save} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save changes</button>

          <fieldset className="rounded-xl border border-slate-200 p-3">
            <legend className="px-1 text-sm font-medium text-slate-700">Change password</legend>
            <div className="space-y-2">
              <input type="password" placeholder="Current password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" maxLength={72} className={field} />
              <input type="password" placeholder="New password (min 8)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" maxLength={72} className={field} />
              <button onClick={changePw} disabled={pwBusy || !cur || next.length < 8} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">{pwBusy ? "Updating…" : "Update password"}</button>
            </div>
          </fieldset>

          {msg && <div role="status" className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{msg.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}{msg.text}</div>}
          <button onClick={del} className="text-sm text-rose-600 hover:underline">Delete my account</button>
        </div>
      </div>
    </div>
  );
}
