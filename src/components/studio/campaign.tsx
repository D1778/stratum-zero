"use client";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Lock, Map as MapIcon } from "lucide-react";
import type { StudioData } from "@/lib/db/queries/studio";
import { tiers } from "@/lib/studio/common";
const chapters = [
  [
    "Wake the station",
    "Rebuild the sensor feed. Learn to scan, compare and count before identifying the first unique signal.",
    [1, 2, 3, 4, 9],
  ],
  [
    "Restore the relay",
    "Group repeated transmissions, locate the balance point and recover the most valuable part of the signal.",
    [16, 17, 18, 19, 21],
  ],
  [
    "Cross the reservoir",
    "Use prefix sums, sliding windows and subsequences to find a path across the flooded sector.",
    [28, 30, 31, 33, 32],
  ],
  [
    "Break the orbit",
    "Trace directed loops and escape a damaged station network. The final system is a tree of dependent relays.",
    [700, 701, 702, 703, 705],
  ],
  [
    "Reignite the core",
    "Plan moves against a rival, repair a damaged signal and schedule the final sequence of reactor merges.",
    [706, 707, 708, 709, 711],
  ],
] as const;
function status(d: StudioData) {
  const ids = chapters.flatMap(([, , ids]) => ids.map((n) => "p" + n));
  const next = ids.findIndex((id) => !d.solved.includes(id));
  return {
    ids,
    next,
    count: ids.filter((id) => d.solved.includes(id)).length,
    active: next < 0 ? 4 : Math.floor(next / 5),
  };
}
export function CampaignLink({ d }: { d: StudioData }) {
  const { count, active } = status(d);
  return (
    <Link className="sz-box sz-mission" href="/studio/campaign">
      <MapIcon />
      <div>
        <small>Campaign · {count}/25 complete</small>
        <h3>{count === 25 ? "Core restored" : chapters[active][0]}</h3>
      </div>
      <ChevronRight />
    </Link>
  );
}
export function Campaign({ d }: { d: StudioData }) {
  const { active, next, ids, count } = status(d);
  return (
    <>
      <section className="sz-hero" data-tier={active + 1}>
        <div>
          <small>{count}/25 systems restored</small>
          <h2>{next < 0 ? "Core restored" : chapters[active][0]}</h2>
          <p>
            {next < 0
              ? "You cleared all five chapters. Try the weekly league."
              : chapters[active][1]}
          </p>
          <Link
            className="sz-primary"
            href={next < 0 ? "/studio/contests" : "/studio/code/" + ids[next]}
          >
            {next < 0 ? "Open league" : count ? "Continue campaign" : "Start campaign"}
          </Link>
        </div>
      </section>
      <p>
        Clear each chapter’s four challenges to reach its boss. Solves from Code Arena count
        here too. You can practise any challenge in the catalog.
      </p>
      {chapters.map(([title, , missions], i) => (
        <section key={title} className="sz-box">
          <small>
            0{i + 1} / {tiers[i]}
          </small>
          <h2>{title}</h2>
          <div className="sz-route">
            {missions.map((n, j) => {
              const id = "p" + n,
                clear = d.solved.includes(id),
                name = d.catalog.find((p) => p.slug === id)?.name;
              const label = (
                <>
                  {j === 4 ? "Boss · " : ""}
                  {name}
                </>
              );
              return clear || next === i * 5 + j ? (
                <Link key={n} href={"/studio/code/" + id} data-clear={clear}>
                  {clear && <ShieldCheck size={16} />}
                  {label}
                </Link>
              ) : (
                <span key={n}>
                  <Lock size={14} />
                  {label}
                </span>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
