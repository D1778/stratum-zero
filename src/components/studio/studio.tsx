import { inventory } from "@/lib/studio/rewards";
("use client");
import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";

import { ChevronRight, Flame, ArrowUpRight } from "lucide-react";
import { nav, path, StudioShell, warmOnIntent } from "./shell";
import type { StudioData } from "@/lib/db/queries/studio";
import { tiers, tracks, perTrack, xp } from "@/lib/studio/common";
import { Campaign, CampaignLink } from "./campaign";
const Analytics = dynamic(() => import("./progress").then((m) => m.Analytics));
const Rewards = dynamic(() => import("./progress").then((m) => m.Rewards));
const Courts = dynamic(() => import("./courts"));
const Catalog = dynamic(() => import("./code").then((m) => m.Catalog));
const Workspace = dynamic(() => import("./code").then((m) => m.Workspace));
const Training = dynamic(() => import("./training").then((m) => m.Training));
const Duel = dynamic(() => import("./duel").then((m) => m.Duel));
const Interview = dynamic(() => import("./social").then((m) => m.Interview));
const Mentor = dynamic(() => import("./social").then((m) => m.Mentor));
const Community = dynamic(() => import("./community").then((m) => m.Community));
const Arcade = dynamic(() => import("./arcade"));
const Labs = dynamic(() => import("./labs"));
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
          <div className="sz-row">
            <span className="v3-face" style={{ color: inventory[d.wallet.active].color }}>
              {inventory[d.wallet.active].icon}
            </span>
            <div>
              <small>{inventory[d.wallet.active].name}</small>
              <h2>{d.stats.rank}</h2>
            </div>
          </div>
          <p>
            {d.stats.points} XP{" "}
            {d.stats.next ? " / " + d.stats.next + " XP to rank up" : " · Top rank"}
          </p>
          <progress max={100} value={d.stats.percent} />
          <div className="sz-row">
            <b>{d.solved.length} solved</b>
            <b>{d.completed.length} drills</b>
            <b>{d.wallet.credits} credits</b>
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
      <div className="v3-doors">
        <Link href="/studio/courts">Multiplayer courts ↗</Link>
        <Link href="/studio/analytics">My analytics ↗</Link>
        <Link href="/studio/rewards">{d.wallet.credits} credits · Rewards ↗</Link>
      </div>
      <CampaignLink d={d} />
      <h2>Choose a mission</h2>
      <div className="sz-grid">
        {nav.slice(1, 8).map(([id, title, Icon], i) => (
          <Link className="sz-box sz-mission" href={path(id)} {...warmOnIntent(id)} key={id}>
            <Icon size={25} />
            <div>
              <h3>{title}</h3>
              <p>
                {
                  [
                    "Write, run and submit code",
                    "Build skills in 12 tracks",
                    "Quiz with 2–8 players",
                    "Football penalties and cricket",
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
    ["First purchase", d.wallet.owned.length - 1, 1],
    ["Collector", d.wallet.owned.length - 1, 4],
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
    case "analytics":
      return <Analytics d={d} />;
    case "rewards":
      return <Rewards d={d} />;
    case "courts":
      return <Courts />;
    case "campaign":
      return <Campaign d={d} />;
    case "saved":
    case "code":
      return d.problem ? <Workspace d={d} p={d.problem} /> : <Catalog d={d} />;
    case "learn":
      return <Training d={d} />;
    case "sports":
    case "battle":
      return <Duel key={d.view} d={d} />;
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
  return (
    <StudioShell view={d.view} points={d.stats.points}>
      <Screen d={d} />
    </StudioShell>
  );
}
