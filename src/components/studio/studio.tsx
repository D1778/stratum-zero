"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Orbit,
  Map as MapIcon,
  CodeXml,
  Swords,
  Gamepad2,
  FlaskConical,
  GraduationCap,
  MessagesSquare,
  ChevronRight,
  Medal,
  Trophy,
  Mic,
  Compass,
  Flame,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import type { StudioData } from "@/lib/db/queries/studio";
import { tiers, tracks, perTrack, xp } from "@/lib/studio/common";
import { Campaign, CampaignLink } from "./campaign";
const Catalog = dynamic(() => import("./code").then((m) => m.Catalog));
const Workspace = dynamic(() => import("./code").then((m) => m.Workspace));
const Training = dynamic(() => import("./training").then((m) => m.Training));
const Duel = dynamic(() => import("./training").then((m) => m.Duel));
const Interview = dynamic(() => import("./social").then((m) => m.Interview));
const Mentor = dynamic(() => import("./social").then((m) => m.Mentor));
const Community = dynamic(() => import("./social").then((m) => m.Community));
const Arcade = dynamic(() => import("./arcade"));
const Labs = dynamic(() => import("./labs"));
const nav = [
  ["home", "Command deck", Orbit],
  ["code", "Code Arena", CodeXml],
  ["learn", "Learning paths", GraduationCap],
  ["battle", "1v1 Battle", Swords],
  ["arcade", "Arcade", Gamepad2],
  ["labs", "Labs", FlaskConical],
  ["interview", "Interview prep", Mic],
  ["campaign", "Campaign", MapIcon],
  ["mentor", "Mentor", Compass],
  ["contests", "Weekly league", Trophy],
  ["achievements", "Achievements", Medal],
  ["community", "Community", MessagesSquare],
] as const;
const path = (id: string) => "/studio" + (id === "home" ? "" : "/" + id);
function Home({ d }: { d: StudioData }) {
  const [copied, set] = useState(false);
  const daily = d.daily,
    won = d.solved.includes(daily.slug);
  return (
    <>
      <section className="sz-hero" data-tier={daily.level}>
        <div>
          <small>Daily Rift &nbsp; / &nbsp; {d.today} UTC</small>
          <h2>{daily.name}</h2>
          <p>
            {tiers[daily.level - 1]} ·{" "}
            {won ? "Solved" : xp[daily.level - 1] + " XP for first solve"}
          </p>
          <div className="sz-row">
            <Link className="sz-primary" href={"/studio/code/" + daily.slug}>
              {won ? "Review solution" : "Take the challenge"} <ArrowUpRight size={17} />
            </Link>
            {won && (
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      "I cleared " +
                        daily.name +
                        " on Stratum Zero! " +
                        location.origin +
                        "/studio/code/" +
                        daily.slug,
                    );
                    set(true);
                  } catch {
                    window.prompt(
                      "Share this challenge",
                      location.origin + "/studio/code/" + daily.slug,
                    );
                  }
                }}
              >
                {copied ? "Copied" : "Share"}
              </button>
            )}
          </div>
        </div>
      </section>
      <div className="sz-grid">
        <section className="sz-box">
          <small>Operator · {d.name}</small>
          <h2>{d.stats.rank}</h2>
          <p>
            {d.stats.points} XP{" "}
            {d.stats.next ? " / " + d.stats.next + " XP to rank up" : " · Top rank"}
          </p>
          <progress max={100} value={d.stats.percent} />
          <div className="sz-row">
            <b>{d.solved.length} solved</b>
            <b>{d.completed.length} drills</b>
            <b>{d.wins} wins</b>
          </div>
        </section>
        <section className="sz-box">
          <small>Last 84 days · UTC</small>
          <h2>
            <Flame size={22} /> {d.stats.streak} day streak
          </h2>
          <div className="sz-heat">
            {d.stats.activity.map((v) => (
              <span
                key={v.date}
                data-on={v.active}
                title={v.date + (v.active ? " · earned XP" : "")}
              />
            ))}
          </div>
          <p>Today · {d.todayPoints} XP earned</p>
        </section>
      </div>
      <CampaignLink d={d} />
      <h2>Choose a mission</h2>
      <div className="sz-grid">
        {nav.slice(1, 7).map(([id, title, Icon], i) => (
          <Link className="sz-box sz-mission" href={path(id)} prefetch={false} key={id}>
            <Icon size={25} />
            <div>
              <h3>{title}</h3>
              <p>
                {
                  [
                    "Write, run and submit code",
                    "Build skills in 12 tracks",
                    "Invite a friend or match up",
                    "Play without risking lives",
                    "Run SQL and trace algorithms",
                    "Rehearse your next round",
                  ][i]
                }
              </p>
            </div>
            <ChevronRight size={18} />
          </Link>
        ))}
      </div>
      <div className="sz-row">
        <Link className="sz-link" href="/play">
          Classic Descent · {d.classic} points
        </Link>
        <Link className="sz-link" href="/leaderboard">
          Sprint leaderboard
        </Link>
      </div>
    </>
  );
}
function Achievements({ d }: { d: StudioData }) {
  const goals = [
    ["First solve", d.solved.length, 1],
    ["Problem solver", d.solved.length, 10],
    ["Century", d.solved.length, 100],
    ["Rival", d.wins, 1],
    ["Duel master", d.wins, 25],
    ["Weekly streak", d.stats.streak, 7],
    ["Month streak", d.stats.streak, 30],
    ["Archivist", d.stars.length, 10],
    ...tracks.flatMap(([name], i) =>
      [1, 5, 10, 25, 50, 100, 150, 200, 270].map(
        (target) =>
          [
            name,
            d.completed.filter((n) => Math.floor(n / perTrack) === i).length,
            target,
          ] as const,
      ),
    ),
  ] as const;
  return (
    <>
      <p>
        {goals.filter(([, n, m]) => n >= m).length} of {goals.length} milestones reached ·
        Streaks and saved challenges reflect current activity.
      </p>
      <div className="sz-grid">
        {goals.map(([title, n, m]) => (
          <div key={title + m} className="sz-box">
            <small>{n >= m ? "◆ Achieved" : Math.min(n, m) + " / " + m}</small>
            <h3>
              {title} · {m}
            </h3>
            <progress max={m} value={Math.min(n, m)} />
          </div>
        ))}
      </div>
    </>
  );
}
function League({ d }: { d: StudioData }) {
  return (
    <>
      <section className="sz-hero">
        <div>
          <small>Week of {d.monday}</small>
          <h2>{d.weekly} XP</h2>
          <p>
            First solves in Code Arena count towards this week’s top 50. Resets Monday at 00:00
            UTC.
          </p>
          <Link className="sz-primary" href="/studio/code">
            Enter arena <ChevronRight size={16} />
          </Link>
        </div>
      </section>
      <section className="sz-box">
        <h2>Weekly standings</h2>
        {d.leaders.map((row) => (
          <div className="sz-item" key={row.player}>
            <small>#{d.leaders.findIndex((v) => v.score === row.score) + 1}</small>
            <div>
              {row.name}
              {d.id === row.player ? " · You" : ""}
            </div>
            <b>{row.score} XP</b>
          </div>
        ))}
        {!d.leaders.length && <p>No solves yet this week. Take the first spot.</p>}
      </section>
    </>
  );
}
function Screen({ d }: { d: StudioData }) {
  switch (d.view) {
    case "campaign":
      return <Campaign d={d} />;
    case "code":
      return d.problem ? <Workspace d={d} p={d.problem} /> : <Catalog d={d} />;
    case "learn":
      return <Training d={d} />;
    case "battle":
      return <Duel d={d} />;
    case "arcade":
      return <Arcade />;
    case "labs":
      return <Labs />;
    case "mentor":
      return <Mentor d={d} />;
    case "interview":
      return <Interview d={d} />;
    case "community":
      return <Community d={d} />;
    case "achievements":
      return <Achievements d={d} />;
    case "contests":
      return <League d={d} />;
    default:
      return <Home d={d} />;
  }
}
export function Studio({ data: d }: { data: StudioData }) {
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
              prefetch={false}
              aria-current={id === d.view ? "page" : undefined}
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
              Studio / {String(nav.findIndex((n) => n[0] === d.view) + 1).padStart(2, "0")}
            </small>
            <h1>{nav.find((n) => n[0] === d.view)?.[1]}</h1>
          </div>
          <Link className="sz-link" href="/profile">
            {d.stats.points} XP · Profile
          </Link>
        </header>
        <select
          aria-label="Studio navigation"
          value={d.view}
          onChange={(e) =>
            router.push(e.target.value === "classic" ? "/play" : path(e.target.value))
          }
        >
          {nav.map(([id, title]) => (
            <option value={id} key={id}>
              {title}
            </option>
          ))}
          <option value="classic">Classic Descent</option>
        </select>
        <Screen d={d} />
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
