"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { redeem } from "@/app/studio/rewards";
import { inventory } from "@/lib/studio/rewards";
import type { StudioData } from "@/lib/db/queries/studio";
type Row = { total: number; correct: number };
function bars(rows: Row[], labels: string[], title: string) {
  const grouped = new Map<string, Row>();
  rows.forEach((r, i) => {
    const a = grouped.get(labels[i]) ?? { total: 0, correct: 0 };
    a.total += r.total;
    a.correct += r.correct;
    grouped.set(labels[i], a);
  });
  return (
    <section className="sz-box">
      <h2>{title}</h2>
      {!rows.length && <p>No attempts yet.</p>}
      {[...grouped]
        .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
        .map(([name, r]) => (
          <div key={name}>
            <div className="v3-line">
              <b>{name.replaceAll("_", " ")}</b>
              <small>
                {r.correct}/{r.total} · {Math.round((100 * r.correct) / r.total)}%
              </small>
            </div>
            <progress max={r.total} value={r.correct} />
          </div>
        ))}
    </section>
  );
}
export function Analytics({ d }: { d: StudioData }) {
  const { coding, quiz, earnings } = d.analytics!;
  const sum = (r: Row[]) => r.reduce((n, a) => n + a.total, 0),
    hits = (r: Row[]) => r.reduce((n, a) => n + a.correct, 0);
  const dates = d.stats.activity.map((a) => a.date);
  const xp = new Map<string, number>();
  for (const e of earnings) xp.set(e.date, (xp.get(e.date) ?? 0) + e.xp);
  const weeks = Array.from({ length: 12 }, (_, i) =>
    dates.slice(i * 7, i * 7 + 7).reduce((n, date) => n + (xp.get(date) ?? 0), 0),
  );
  const weak = coding
    .filter((r) => r.correct < r.total && !d.solved.includes(r.problem))
    .sort((a, b) => b.total - a.total)[0];
  const practice = Math.round(
    100 *
      ((hits(coding) + hits(quiz)) / Math.max(1, sum(coding) + sum(quiz))) *
      Math.min(1, (sum(coding) + sum(quiz)) / 20),
  );
  const [focus, select] = useState(d.today);
  return (
    <>
      <div className="v3-stats">
        {[
          ["Solved", d.solved.length],
          ["Submissions", sum(coding)],
          ["Quiz accuracy", sum(quiz) ? Math.round((100 * hits(quiz)) / sum(quiz)) + "%" : "—"],
          [
            "Avg. answer",
            sum(quiz)
              ? (quiz.reduce((n, r) => n + r.ms, 0) / sum(quiz) / 1000).toFixed(1) + "s"
              : "—",
          ],
        ].map(([label, n]) => (
          <div key={label}>
            <small>{label}</small>
            <h2>{n}</h2>
          </div>
        ))}
      </div>
      <section className="sz-box">
        <div className="v3-line">
          <h2>Activity</h2>
          <small>
            {focus} · {xp.get(focus) ?? 0} XP
          </small>
        </div>
        <div className="v3-heat">
          {dates.map((date) => (
            <button
              key={date}
              title={date + " · " + (xp.get(date) ?? 0) + " XP"}
              aria-label={date}
              onFocus={() => select(date)}
              onMouseEnter={() => select(date)}
              onClick={() => select(date)}
              style={{
                background: xp.has(date)
                  ? "rgba(82,255,207," + Math.min(1, 0.32 + xp.get(date)! / 120) + ")"
                  : "#202c50",
              }}
            />
          ))}
        </div>
        <p>
          {d.stats.streak} day streak · Best day{" "}
          {Array.from(xp.values()).reduce((best, n) => Math.max(best, n), 0)} XP
        </p>
        <div className="v3-weeks">
          {weeks.map((n, i) => (
            <div
              key={i}
              title={dates[i * 7] + " · " + n + " XP"}
              style={{ height: Math.max(3, (100 * n) / Math.max(1, ...weeks)) + "%" }}
            />
          ))}
        </div>
        <small>
          12 rolling weeks · {weeks[11]} XP in the last seven days · {weeks[10]} XP the seven
          days before
        </small>
      </section>
      <div className="sz-grid">
        {bars(
          coding,
          coding.map((r) => r.language),
          "Language acceptance",
        )}
        {bars(
          coding,
          coding.map((r) => r.topic),
          "Coding by topic",
        )}
        {bars(
          quiz,
          quiz.map((r) => r.category),
          "Sprint accuracy",
        )}
      </div>
      <section className="sz-box">
        <small>Practice indicator</small>
        <h2>Interview readiness · {practice}/100</h2>
        <progress max={100} value={practice} />
        <p>
          Correct answers and accepted submissions divided by all attempts, with a minimum
          denominator of 20. A practice estimate only.
        </p>
        <Link
          className="sz-primary"
          href={weak ? "/studio/code/" + weak.problem : "/studio/interview"}
        >
          {weak ? "Retry " + weak.topic : "Practise an interview"}
        </Link>
      </section>
    </>
  );
}
export function Rewards({ d }: { d: StudioData }) {
  const w = d.wallet,
    a = inventory[w.active],
    router = useRouter(),
    [busy, start] = useTransition(),
    [message, set] = useState("");
  function act(action: "claim" | "wear", slug: string) {
    start(async () => {
      try {
        const ok = await redeem(action, slug);
        set(
          ok
            ? action === "claim"
              ? "Reward claimed"
              : "Look equipped"
            : "Check your credits or refresh.",
        );
        router.refresh();
      } catch {
        set("Unable to save. Try again.");
      }
    });
  }
  return (
    <>
      <section className="sz-box">
        <div className="sz-row">
          <span className="v3-face" style={{ color: a.color }}>
            {a.icon}
          </span>
          <div>
            <small>
              {a.name} · {d.stats.rank}
            </small>
            <h2>{d.name}</h2>
            <b>
              {d.stats.points} XP · {w.credits} credits
            </b>
          </div>
        </div>
        <progress max={100} value={d.stats.percent} />
        <p>
          {d.stats.next
            ? d.stats.next - d.stats.points + " XP to next rank"
            : "Top rank reached"}{" "}
          · Earn one credit per five XP. Cosmetics change your Studio avatar, frame and title.
        </p>
      </section>
      {message && (
        <b className="v3-unlock" role="status" key={w.active + "-" + w.credits}>
          {message}
        </b>
      )}
      <h2>Missions</h2>
      <div className="sz-grid">
        {w.missions.map((m) => (
          <section className="sz-box" key={m.id}>
            <small>+{m.reward} credits</small>
            <h3>{m.name}</h3>
            <progress value={Math.min(m.goal, m.value)} max={m.goal} />
            <button
              disabled={busy || m.claimed || m.value < m.goal}
              onClick={() => act("claim", m.id)}
            >
              {m.claimed
                ? "Claimed"
                : m.value >= m.goal
                  ? "Claim reward"
                  : m.value + " / " + m.goal}
            </button>
          </section>
        ))}
      </div>
      <h2>Cosmetic shop</h2>
      <div className="sz-grid">
        {inventory.map((item, i) => (
          <section className="sz-box" key={item.name}>
            <span className="v3-face" style={{ color: item.color }}>
              {item.icon}
            </span>
            <h3>{item.name}</h3>
            <button
              disabled={
                busy || i === w.active || (!w.owned.includes(i) && item.cost > w.credits)
              }
              onClick={() => act("wear", String(i))}
            >
              {w.active === i
                ? "Equipped"
                : w.owned.includes(i)
                  ? "Equip"
                  : "Unlock · " + item.cost + " credits"}
            </button>
          </section>
        ))}
      </div>
      <section className="sz-box">
        <h2>Season {w.season}</h2>
        <p>
          Your season · {w.monthly} XP. Top 20 by Studio XP this month, resets on the first at
          00:00 UTC.
        </p>
        {d.seasonBoard.map((p, i) => (
          <div key={i} className="v3-line">
            <b>
              #{d.seasonBoard.findIndex((x) => x.score === p.score) + 1} {p.name}
            </b>
            <small>{p.score} XP</small>
          </div>
        ))}
      </section>
    </>
  );
}
