import Link from "next/link";
import { Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { standings } from "@/lib/db/queries/player";
import { filters } from "@/lib/validation/player";
import { levels } from "@/lib/game/levels";
import { PlayerNav } from "@/components/player/nav";

export const metadata = { title: "Leaderboard", robots: { index: false } };
function url(level: number, range: string) {
  return "/leaderboard?level=" + level + "&range=" + range;
}
export default async function Leaderboard({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; range?: string }>;
}) {
  const user = await requireUser();
  const { level, range } = filters.catch({ level: 1, range: "all" }).parse(await searchParams);
  const { entries, me } = await standings(user.id, { level, range });
  function row(r: (typeof entries)[number]) {
    return (
      <tr key={r.slot} className={r.mine ? "my-row" : ""}>
        <td>
          {r.rank <= 3 && (
            <Trophy
              size={16}
              aria-hidden
              className={["", "tier-gold", "tier-silver", "tier-bronze"][r.rank]}
            />
          )}
          {r.rank}
        </td>
        <th scope="row">
          {r.displayName}
          {r.mine && <span className="you">You</span>}
        </th>
        <td>{r.completed}</td>
        <td>{r.points.toLocaleString("en-US")}</td>
      </tr>
    );
  }
  return (
    <main className="player leaderboard">
      <PlayerNav current="leaderboard" />
      <section className="player-panel">
        <p className="eyebrow">Top 50 players</p>
        <h1>Leaderboard</h1>
        <p>
          Completed sprint scores minus 1 point per answered question on sprints you chose to
          replace. Resuming is free.{" "}
          {range === "week" && "The week starts on Monday at 00:00 UTC."}
        </p>
        <div className="rank-filters">
          <nav aria-label="Level">
            {levels.map((l) => (
              <Link
                key={l.id}
                href={url(l.id, range)}
                aria-current={l.id === level ? "true" : undefined}
              >
                {l.name}
                <small>{l.difficulty}</small>
              </Link>
            ))}
          </nav>
          <nav aria-label="Time range">
            {(["all", "week"] as const).map((t) => (
              <Link
                key={t}
                href={url(level, t)}
                aria-current={range === t ? "true" : undefined}
              >
                {t === "week" ? "This week" : "All time"}
              </Link>
            ))}
          </nav>
        </div>
        {entries.length ? (
          <>
            <table className="rank-table">
              <caption className="sr-only">
                {levels[level - 1].name} rankings, {range === "week" ? "this week" : "all time"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Player</th>
                  <th scope="col">Completed</th>
                  <th scope="col">Points</th>
                </tr>
              </thead>
              <tbody>{entries.map(row)}</tbody>
              {me && me.slot > 50 && (
                <tfoot>
                  <tr>
                    <td colSpan={4}>Your rank</td>
                  </tr>
                  {row(me)}
                </tfoot>
              )}
            </table>
            {!me && (
              <p className="rank-note">Complete a sprint at this level to join the board.</p>
            )}
          </>
        ) : (
          <div className="player-empty">
            <Trophy />
            <h2>No scores yet</h2>
            <p>
              Be the first to finish a {levels[level - 1].name} sprint{" "}
              {range === "week" ? "this week" : ""}.
            </p>
            <Link href="/" className="button primary">
              Choose level
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
