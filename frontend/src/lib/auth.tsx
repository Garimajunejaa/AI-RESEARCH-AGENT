import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, api, setAuthToken, setUnauthorizedHandler } from "./api";
import type { AuthResponse, User } from "./types";

const TOKEN_KEY = "ara.token";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  bootError: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (u: User) => void;
  retry: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const clear = useCallback(() => {
    setAuthToken(null);
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
    setUserState(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clear);
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  useEffect(() => {
    let token: string | null = null;
    try { token = localStorage.getItem(TOKEN_KEY); } catch { /* ignore */ }
    if (!token) { setLoading(false); return; }
    setAuthToken(token);
    setLoading(true);
    setBootError(null);
    api<User>("/api/me")
      .then(setUserState)
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) clear();
        else setBootError((e as Error).message);
      })
      .finally(() => setLoading(false));
  }, [attempt, clear]);

  const accept = useCallback((res: AuthResponse) => {
    setAuthToken(res.token);
    try { localStorage.setItem(TOKEN_KEY, res.token); } catch { /* ignore */ }
    setUserState(res.user);
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      user, loading, bootError,
      login: async (email, password) => accept(await api<AuthResponse>("/api/auth/login", { method: "POST", body: { email, password } })),
      signup: async (name, email, password) => accept(await api<AuthResponse>("/api/auth/signup", { method: "POST", body: { name, email, password } })),
      logout: clear,
      setUser: setUserState,
      retry: () => setAttempt((n) => n + 1),
    }),
    [user, loading, bootError, accept, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
