"use client";
import { type ReactNode, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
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
  BookOpen,
} from "lucide-react";
export const nav = [
  ["home", "Command deck", Orbit],
  ["code", "Code Arena", CodeXml],
  ["learn", "Learning paths", GraduationCap],
  ["battle", "Quiz Battle", Swords],
  ["sports", "1v1 Sports", Trophy],
  ["arcade", "Arcade", Gamepad2],
  ["labs", "Labs", FlaskConical],
  ["interview", "Interview prep", Mic],
  ["campaign", "Campaign", MapIcon],
  ["mentor", "Mentor", Compass],
  ["contests", "Weekly league", Trophy],
  ["achievements", "Achievements", Medal],
  ["saved", "Saved challenges", Bookmark],
  ["community", "Community", MessagesSquare],
] as const;
export const path = (id: string) => "/studio" + (id === "home" ? "" : "/" + id);

const modules: Record<string, () => Promise<unknown>> = {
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
  const [quiet, toggle] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("sz-lightweight") === "1") queueMicrotask(() => toggle(true));
    } catch {}
  }, []);
  return (
    <main className="studio" data-quiet={quiet}>
      <aside>
        <nav aria-label="Studio">
          <small>Studio navigation</small>
          {nav.map(([id, title, Icon]) => (
            <Link
              key={id}
              href={path(id)}
              {...warmOnIntent(id)}
              aria-current={id === view ? "page" : undefined}
            >
              <Icon size={18} />
              {title}
            </Link>
          ))}
          <Link href="/play">
            <BookOpen size={18} />
            Classic Descent
          </Link>
        </nav>
      </aside>
      <div className="sz-main">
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
