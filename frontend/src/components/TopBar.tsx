import {
  ChevronDown,
  Info,
  LogOut,
  Mail,
  Menu,
  Settings,
  Sparkles,
  LayoutDashboard,
  History,
  X,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import Avatar from "./Avatar";

interface Props {
  user: { id: string; name: string; email: string; avatar: string | null };
  onLogout: () => void;
}

const NAV_LINKS = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/history", label: "History", icon: History },
  { path: "/about", label: "About", icon: Info },
  { path: "/contact", label: "Contact", icon: Mail },
] as const;

export default function TopBar({ user, onLogout }: Props) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    function handleMobileOutside(event: MouseEvent) {
      if (mobileNavRef.current && !mobileNavRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener("mousedown", handleMobileOutside);
    }
    return () => document.removeEventListener("mousedown", handleMobileOutside);
  }, [mobileMenuOpen]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    if (menuOpen || mobileMenuOpen) {
      document.addEventListener("keydown", handleEscape);
    }
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen, mobileMenuOpen]);

  return (
    <header
      className="no-print sticky top-0 z-40 relative w-full border-b border-slate-800/70 bg-[#0f172a]/95 backdrop-blur-xl"
      role="banner"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Left: Brand */}
        <Link
          to="/"
          onClick={() => {
            setMenuOpen(false);
            setMobileMenuOpen(false);
          }}
          className="flex min-w-0 items-center gap-2 text-white shrink-0"
          aria-label="AI Research Agent Home"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <span className="truncate text-sm font-bold tracking-tight text-white sm:text-lg">
            AI Research Agent
          </span>
        </Link>

        {/* Right: Desktop Nav + Mobile Menu Button + Profile */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
          <nav
            className="hidden items-center gap-1 md:flex lg:gap-2 whitespace-nowrap"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map(({ path, label, icon: Icon }) => {
              const active = location.pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setMenuOpen(false);
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition md:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {/* Profile Dropdown */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((m) => !m);
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-1.5 sm:gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-2 sm:px-3 py-1 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition shrink-0"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar user={user} size={28} />
              <span className="hidden sm:block max-w-[120px] truncate">{user.name}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 py-1.5 shadow-2xl shadow-black/50"
              >
                <div className="border-b border-slate-800 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                </div>
                <Link
                  to="/settings"
                  role="menuitem"
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                  onClick={() => setMenuOpen(false)}
                >
                  <Settings className="h-4 w-4" /> Settings
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-rose-400 hover:bg-slate-800 hover:text-rose-300"
                >
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Mobile Menu Card (Does NOT push page content down) */}
      {mobileMenuOpen && (
        <div
          ref={mobileNavRef}
          className="absolute right-3 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-700/80 bg-[#0b1120] p-2 shadow-2xl shadow-black/60 md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map(({ path, label, icon: Icon }) => {
              const active = location.pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
            <Link
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                location.pathname === "/settings"
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Settings</span>
            </Link>
            <div className="my-1 border-t border-slate-800" />
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-400 hover:bg-slate-800/80 hover:text-rose-300 transition"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Log out</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}