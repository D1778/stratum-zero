import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Bug,
  Zap,
  Layers3,
  ShieldCheck,
  LockKeyhole,
  Orbit,
  Undo2,
  Check,
  Medal,
  History,
} from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { playerOverview } from "@/lib/db/queries/player";
import { levels } from "@/lib/game/levels";
import { historyPage } from "@/lib/validation/player";
import { ProfileSettings } from "@/components/player/profile-settings";
import { PlayerNav } from "@/components/player/nav";
import { SignOut } from "@/components/auth/sign-out";
export const metadata = { title: "Profile", robots: { index: false } };
const icons: Record<string, typeof Bug> = {
  "bug-slayer": Bug,
  lightspeed: Zap,
  "first-descent": Layers3,
  flawless: ShieldCheck,
  "abyss-walker": Orbit,
  comeback: Undo2,
};
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const number = new Intl.NumberFormat("en-US");
export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireUser();
  const page = historyPage.catch(1).parse((await searchParams).page);
  const { profile, stats, badges, history, pages, active } = await playerOverview(
    user.id,
    page,
  );
  const level = levels[profile.selectedLevel - 1];
  const total = badges.filter((b) => b.earnedAt).length;
  return (
    <main className="player">
      <PlayerNav current="profile" />
      <section className="player-panel identity">
        <div className="player-line">
          <div className="monogram" aria-hidden>
            {Array.from(profile.displayName)[0]?.toUpperCase()}
          </div>
          <div className="player-name">
            <p className="eyebrow">Player profile</p>
            <h1>{profile.displayName}</h1>
            <p>
              {level.name} · {level.difficulty}{" "}
              <span>Joined {date.format(profile.createdAt)}</span>
            </p>
          </div>
          <ProfileSettings
            key={JSON.stringify([profile.displayName, level.id, profile.soundEnabled])}
            name={profile.displayName}
            level={level.id}
            sound={profile.soundEnabled}
          />
        </div>
        <dl className="player-stats">
          {(
            [
              ["Total points", profile.totalPoints],
              ["Sprints completed", stats.completed],
              ["Correct answers", stats.correct],
              ["Best streak", stats.bestStreak],
            ] as const
          ).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{number.format(value)}</dd>
            </div>
          ))}
        </dl>
      </section>
      {active && (
        <Link className="resume-player" href={"/play?run=" + active.sprintId}>
          Resume {levels[active.level - 1].name} · {levels[active.level - 1].difficulty}
          <ArrowRight size={18} />
        </Link>
      )}
      <section className="player-panel cabinet">
        <div className="player-line">
          <h2>Badge cabinet</h2>
          <span className="stat-label">
            {total} / {badges.length} special
          </span>
        </div>
        <ul className="tier-list">
          {(["gold", "silver", "bronze"] as const).map((t) => (
            <li key={t} className={"tier-" + t}>
              <Medal aria-hidden />
              {t} <strong>{stats[t]}</strong>
            </li>
          ))}
        </ul>
        <ul className="badge-list">
          {badges.map((b) => {
            const Icon = icons[b.key] ?? Medal;
            return (
              <li key={b.key} className={b.earnedAt ? "earned" : "locked"}>
                <div className="badge-emblem">
                  <Icon size={25} aria-hidden />
                </div>
                <div>
                  <h3>{b.name}</h3>
                  <p>{b.description}</p>
                  <small>
                    {b.earnedAt ? (
                      <>
                        <Check size={13} />
                        Earned {date.format(b.earnedAt)}
                      </>
                    ) : (
                      <>
                        <LockKeyhole size={12} />
                        Locked
                      </>
                    )}
                  </small>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="player-panel">
        <div className="player-line">
          <h2>Sprint history</h2>
          <span className="stat-label">{stats.total} total</span>
        </div>
        {history.length ? (
          <ul className="run-list">
            {history.map((r) => {
              const stratum = levels[r.level - 1];
              return (
                <li key={r.id}>
                  <Link
                    prefetch={false}
                    href={
                      r.status === "active"
                        ? "/play?run=" + r.id
                        : "/sprint/" + r.id + "/summary"
                    }
                  >
                    <div>
                      <strong>
                        {stratum.name} · {stratum.difficulty}
                      </strong>
                      <small>{date.format(r.endedAt ?? r.startedAt)}</small>
                    </div>
                    <span className={"run-status tier-" + r.badgeTier}>
                      {r.badgeTier ?? r.status}
                    </span>
                    <div>
                      <strong>{r.score} pts</strong>
                      <small>{r.correct} correct</small>
                    </div>
                    <ChevronRight size={17} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="player-empty">
            <History />
            <p>
              {page > 1
                ? "No more sprints."
                : "Play your first sprint to see your results here."}
            </p>
            <Link className="button primary" href={page > 1 ? "/profile" : "/play"}>
              {page > 1 ? "Latest results" : "Play now"}
            </Link>
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="History pages" className="player-line">
            {page > 1 && (
              <Link className="button" href={"/profile?page=" + (page - 1)}>
                Newer
              </Link>
            )}
            {page < pages && (
              <Link className="button" href={"/profile?page=" + (page + 1)}>
                Older
              </Link>
            )}
          </nav>
        )}
      </section>
      <SignOut />
    </main>
  );
}
