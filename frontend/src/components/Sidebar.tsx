import { ChevronLeft, ChevronRight, History, LayoutDashboard, Settings, Sparkles } from "lucide-react";
import { NavLink } from "react-router-dom";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  userName: string;
}

const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/history", label: "History", icon: History },
  { path: "/settings", label: "Settings", icon: Settings },
] as const;

export default function Sidebar({ collapsed, onToggle, userName }: Props) {
  return (
    <aside
      className={`flex flex-col h-full border-r border-slate-800/60 bg-[#0f172a] transition-all duration-300 ease-out ${collapsed ? "w-16" : "w-64"}`}
      aria-label="Main navigation"
    >
      {/* Header with logo and toggle in clean, separate slots */}
      <div className="flex h-16 items-center px-4 border-b border-slate-800/60">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Sparkles className="h-5 w-5" />
          </div>
          {!collapsed && (
            <span className="text-sm font-bold tracking-tight text-white truncate">AI Research</span>
          )}
        </div>
        <div className="flex shrink-0">
          <button
            onClick={onToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition duration-200"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto" aria-label="Navigation">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => `
              flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-200
              ${isActive
                ? "bg-indigo-600/20 text-white border-l-4 border-indigo-500"
                : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
              }
              ${collapsed ? "justify-center" : ""}
            `}
            title={collapsed ? label : undefined}
          >
            <Icon className="flex h-5 w-5 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="text-sm font-medium">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800/60">
        {!collapsed ? (
          <div className="rounded-xl border border-slate-800/50 bg-slate-900/50 p-3 text-xs text-slate-400">
            Signed in as <span className="font-medium text-slate-200">{userName}</span>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800/50 bg-slate-900/50 p-3 text-center text-slate-400">
            <Sparkles className="mx-auto h-4 w-4 mb-1 text-indigo-400" />
          </div>
        )}
      </div>
    </aside>
  );
}
