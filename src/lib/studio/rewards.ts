export const inventory = [
  { name: "Scout", cost: 0, color: "#52ffcf", icon: "◇" },
  { name: "Orbit", cost: 15, color: "#78baff", icon: "◉" },
  { name: "Night pilot", cost: 40, color: "#c392ff", icon: "✦" },
  { name: "Solar knight", cost: 90, color: "#ffcb64", icon: "♞" },
  { name: "Star commander", cost: 180, color: "#ff7895", icon: "♛" },
];
export type Entry = { kind: string; slug: string; points: number; createdAt: Date };
export function wallet(log: Entry[], now: Date) {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const today = iso(now),
    season = today.slice(0, 7),
    monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const week = iso(monday);
  const earned = log.filter((l) => l.points > 0);
  const sum = (rows: Entry[]) => rows.reduce((n, l) => n + l.points, 0);
  const monthly = sum(earned.filter((l) => iso(l.createdAt).startsWith(season)));
  const owned = [0, ...log.filter((l) => l.kind === "cosmetic").map((l) => Number(l.slug))];
  const missions = [
    {
      name: "Earn 15 XP today",
      id: "daily-" + today,
      value: sum(earned.filter((l) => iso(l.createdAt) === today)),
      goal: 15,
      reward: 10,
    },
    {
      name: "Clear 3 challenges this week",
      id: "week-" + week,
      value: earned.filter((l) => l.kind === "solve" && iso(l.createdAt) >= week).length,
      goal: 3,
      reward: 40,
    },
    {
      name: "Collect 500 XP this season",
      id: "season-" + season,
      value: monthly,
      goal: 500,
      reward: 100,
    },
  ].map((m) => ({ ...m, claimed: log.some((l) => l.kind === "mission" && l.slug === m.id) }));
  const credits =
    Math.floor(sum(earned) / 5) +
    sum(
      log
        .filter((l) => l.kind === "mission")
        .map((l) => ({
          ...l,
          points: Number(
            l.slug.split("-")[0] === "daily" ? 10 : l.slug.startsWith("week-") ? 40 : 100,
          ),
        })),
    ) -
    owned.reduce((n, i) => n + inventory[i].cost, 0);
  return {
    credits,
    owned,
    missions,
    monthly,
    season,
    active: Number(log.find((l) => l.kind === "wear")?.slug ?? 0),
  };
}
