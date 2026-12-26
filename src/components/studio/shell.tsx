"use client";
import { type ReactNode, useState, useEffect } from "react";
import { Controls } from "./controls";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ContactRound,
  PanelLeftClose,
  PanelLeftOpen,
  Bookmark,
  ChartNoAxesCombined,
  Gift,
  Joystick,
  Orbit,
  Map as MapIcon,
  CodeXml,
  Swords,
  Gamepad2,
  FlaskConical,
  GraduationCap,
  MessagesSquare,
  Medal,
  Trophy,
  Mic,
  Compass,
  ChevronsDown,
  Goal,
} from "lucide-react";
export const nav = [
  ["home", "Command deck", Orbit],
  ["code", "Code Arena", CodeXml],
  ["learn", "Learning paths", GraduationCap],
  ["battle", "Quiz Battle", Swords],
  ["sports", "1v1 Sports", Goal],
  ["arcade", "Arcade", Gamepad2],
  ["labs", "Labs", FlaskConical],
  ["interview", "Interview prep", Mic],
  ["campaign", "Campaign", MapIcon],
  ["mentor", "Mentor", Compass],
  ["contests", "Weekly league", Trophy],
  ["achievements", "Achievements", Medal],
  ["saved", "Saved challenges", Bookmark],
  ["courts", "Multiplayer courts", Joystick],
  ["portfolio", "Developer portfolio", ContactRound],
  ["analytics", "My analytics", ChartNoAxesCombined],
  ["rewards", "Rewards", Gift],
  ["community", "Community", MessagesSquare],
] as const;
export const path = (id: string) => "/studio" + (id === "home" ? "" : "/" + id);

const sections = [
  ["", ["home"]],
  ["Practice", ["code", "learn", "labs", "interview", "mentor", "saved"]],
  ["Play", ["campaign", "battle", "sports", "courts", "arcade", "classic"]],
  ["Hub", ["analytics", "portfolio", "rewards", "contests", "achievements", "community"]],
] as const;
const destinations = [...nav, ["classic", "Classic Descent", ChevronsDown] as const];

const modules: Record<string, () => Promise<unknown>> = {
  analytics: () => import("./progress"),
  rewards: () => import("./progress"),
  courts: () => import("./courts"),
  code: () => import("./code"),
  learn: () => import("./training"),
  battle: () => import("./duel"),
  sports: () => import("./duel"),
  arcade: () => import("./arcade"),
  labs: () => import("./labs"),
  mentor: () => import("./social"),
  saved: () => import("./code"),
  community: () => import("./community"),
  interview: () => import("./social"),
};
// Fetch only the requested UI module. Never cache personal or game data here.
export function warmOnIntent(id: string) {
  const warm = () => {
    void modules[id]?.().catch(() => {});
  };
  return { onMouseEnter: warm, onFocus: warm, onPointerDown: warm };
}
export function StudioShell({
  view,
  points,
  children,
}: {
  view: string;
  points?: number;
  children: ReactNode;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  function toggleSidebar() {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem("sz-sidebar-collapsed", collapsed ? "0" : "1");
    } catch {}
  }
  const [quiet, toggle] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("sz-sidebar-collapsed") === "1")
        queueMicrotask(() => setCollapsed(true));
      if (localStorage.getItem("sz-lightweight") === "1") queueMicrotask(() => toggle(true));
    } catch {}
  }, []);
  return (
    <main className="studio" data-quiet={quiet} data-collapsed={collapsed}>
      <aside>
        <nav aria-label="Studio">
          <button
            type="button"
            className="sz-sidebar-toggle"
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={toggleLabel}
            onClick={toggleSidebar}
          >
            <ToggleIcon size={18} aria-hidden="true" />
            {!collapsed && "Collapse sidebar"}
          </button>
          {sections.map(([label, ids]) => (
            <div className="sz-nav-group" key={label}>
              {label && <small>{label}</small>}
              {ids.map((id) => {
                const [, title, Icon] = destinations.find(([key]) => key === id)!;
                return (
                  <Link
                    key={id}
                    prefetch={false}
                    href={id === "classic" ? "/play" : path(id)}
                    {...warmOnIntent(id)}
                    aria-current={id === view ? "page" : undefined}
                  >
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    <span>{title}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>
      <div className="sz-main">
        <Controls
          links={destinations.map(([id, title]) => ({
            title,
            url: id === "classic" ? "/play" : path(id),
          }))}
        />{" "}
        <header>
          <div>
            <small>
              Studio / {String(nav.findIndex((n) => n[0] === view) + 1).padStart(2, "0")}
            </small>
            <h1>{nav.find((n) => n[0] === view)?.[1]}</h1>
          </div>
          <Link className="sz-link" href="/profile">
            {points !== undefined ? points + " XP · " : ""}Profile
          </Link>
        </header>
        <select
          aria-label="Studio navigation"
          value={view}
          onChange={(e) => {
            warmOnIntent(e.target.value).onFocus();
            router.push(e.target.value === "classic" ? "/play" : path(e.target.value));
          }}
        >
          {nav.map(([id, title]) => (
            <option value={id} key={id}>
              {title}
            </option>
          ))}
          <option value="classic">Classic Descent</option>
        </select>
        {children}
        <footer className="sz-row">
          <button
            aria-pressed={quiet}
            onClick={() => {
              toggle(!quiet);
              try {
                localStorage.setItem("sz-lightweight", quiet ? "0" : "1");
              } catch {}
            }}
          >
            Low motion · {quiet ? "On" : "Off"}
          </button>
          <small>Pause Studio background effects on this device</small>
        </footer>
      </div>
    </main>
  );
}
