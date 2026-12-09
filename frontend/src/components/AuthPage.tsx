import { AlertCircle, Eye, EyeOff, History, Loader2, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../lib/auth";

const FEATURES = [
  { icon: Search, text: "Autonomous real-time deep web synthesis" },
  { icon: ShieldCheck, text: "Fact-checked reports with multi-source verification" },
  { icon: History, text: "Saved intelligence vault & export options" },
];

export default function AuthPage() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !name.trim()) return setError("Please enter your name.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      if (mode === "signup") await signup(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";

  return (
    <div className="grid min-h-screen bg-[#0b1120] text-slate-100 lg:grid-cols-2">
      <section className="hidden flex-col justify-between border-r border-slate-800/80 bg-gradient-to-br from-slate-950 via-[#0b1120] to-indigo-950 p-12 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">AI Research Agent</span>
        </div>
        <div className="max-w-md my-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-400 mb-6">
            <Sparkles className="h-3.5 w-3.5" /> Intelligence Platform V2.0
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Autonomous <br />
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-indigo-200 bg-clip-text text-transparent">
              Market Intelligence
            </span>
          </h1>
          <p className="mt-4 text-sm text-slate-400 leading-relaxed">
            The next-generation research platform. Live web synthesis, multi-dimensional analysis, visual charts, and verified citations delivered in seconds.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-indigo-400">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="text-xs text-slate-500">
          © {new Date().getFullYear()} AI Research Agent. Enterprise-grade AI intelligence.
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden mb-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">AI Research Agent</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {mode === "login" ? "Welcome back" : "Get started"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {mode === "login" ? "Sign in to access your intelligence dashboard." : "Create your account to unlock full research capabilities."}
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs font-semibold" role="tablist">
            {(["login", "signup"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                type="button"
                onClick={() => { setMode(m); setError(null); }}
                className={`rounded-lg py-2.5 transition ${mode === m ? "bg-indigo-600 text-white shadow-sm" : "text-slate-400 hover:text-slate-200"}`}
              >
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="John Doe" className={input} />
              </div>
            )}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-slate-300">Work Email</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="name@company.com" className={input} />
            </div>
            <div>
              <label htmlFor="pw" className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
              <div className="relative">
                <input id="pw" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} maxLength={72}
                  autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="••••••••" className={`${input} pr-10`} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === "signup" && <p className="mt-1 text-[11px] text-slate-500">Must be at least 8 characters long.</p>}
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-900/60 bg-rose-950/40 p-3 text-xs text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60 transition">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? "Sign In to Dashboard" : "Create Account"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
