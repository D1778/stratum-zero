import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Award, Check, X } from "lucide-react";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { GameError, summary } from "@/lib/db/queries/sprints";
import { levels } from "@/lib/game/levels";

export const metadata = { title: "Sprint summary" };
export default async function Summary({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const data = await summary(user.id, id).catch((e) => {
    if (e instanceof GameError) {
      if (e.status === 404) notFound();
      redirect("/play?run=" + id);
    }
    throw e;
  });
  const level = levels[data.level - 1];
  return (
    <main className="report">
      <section className="console-panel">
        <div className="question-top">
          {level.name} · {level.difficulty}
        </div>
        <div className={"medallion " + (data.badgeTier ?? "neutral")}>
          <svg viewBox="-60 -60 120 120" aria-hidden="true">
            <path
              d="M0 -56 49 -28V28L0 56 -49 28V-28Z"
              fill="currentColor"
              fillOpacity=".1"
              stroke="currentColor"
            />
            <path
              d="M0 -48 42 -24V24L0 48 -42 24V-24Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              d="M-29 19 0 35 29 19 M-28 -18 0 -34 28 -18"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <text textAnchor="middle" y="10" fontSize="30" fontWeight="700" fill="currentColor">
              {data.correctCount}
            </text>
          </svg>
          {data.badgeTier && <strong>{data.badgeTier} badge</strong>}
        </div>
        <h1>
          {data.status === "completed"
            ? "Sprint complete"
            : data.status === "collapsed"
              ? "Out of lives"
              : "Sprint abandoned"}
        </h1>
        <p>
          {data.correctCount} correct out of {data.results.length} answered
        </p>
        <div className="result-track">
          {data.results.map((r) => (
            <span key={r.position} className={r.correct ? "win" : "loss"}>
              {r.correct ? (
                <Check size={16} aria-label="Correct" />
              ) : (
                <X size={16} aria-label="Incorrect" />
              )}
            </span>
          ))}
        </div>
        <div className="metrics">
          <div>
            <small>Score</small>
            <strong>{data.score}</strong>
          </div>
          <div>
            <small>Accuracy</small>
            <strong>{data.accuracy}%</strong>
          </div>
          <div>
            <small>Best streak</small>
            <strong>{data.maxStreak}</strong>
          </div>
        </div>
        {data.badges.length > 0 && (
          <section className="unlocks">
            <h2>New badges</h2>
            {data.badges.map((b) => (
              <div key={b.key}>
                <Award />
                <p>
                  <strong>{b.name}</strong>
                  {b.description}
                </p>
              </div>
            ))}
          </section>
        )}
        <div className="answer-actions">
          <Link href="/profile" className="button">
            Profile
          </Link>
          <Link className="button primary" href="/play">
            Next sprint <ArrowRight size={16} />
          </Link>
        </div>
        <Link className="button" href="/leaderboard">
          Leaderboard
        </Link>
      </section>
    </main>
  );
}
