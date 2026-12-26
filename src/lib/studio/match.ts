import { drill } from "./drills";
export const formats = ["quiz", "football", "cricket"] as const;
export type Format = (typeof formats)[number];
export const roundMs = 25000,
  ttl = 600000;
export const capacity = (kind: Format) => (kind === "quiz" ? 8 : 2);
export type Seat = {
  id: string;
  name: string;
  score: number;
  pick?: number;
  guard?: number;
  left?: boolean;
};
export type Match = {
  kind: Format;
  players: Seat[];
  questions: [number, number][];
  round: number;
  deadline: number;
  finished?: number;
  last?: {
    round: number;
    answer?: number;
    plays: { shot?: number; guard?: number; points: number }[];
  };
};
export function rounds(m: Match) {
  return m.kind === "cricket" ? 6 : 5;
}
export function begin(m: Match, now: number) {
  if (!m.deadline && m.players.length >= 2 && !m.finished) m.deadline = now + roundMs;
}
function question(m: Match) {
  return drill(...m.questions[m.round]);
}
function complete(m: Match, at: number) {
  const answer = m.kind === "quiz" ? question(m).answer : undefined;
  const plays = m.players.map((p, i) => {
    const guard = m.players[1 - i]?.guard;
    let points = 0;
    if (!p.left && p.pick !== undefined) {
      if (m.kind === "quiz") points = Number(question(m).card.choices[p.pick] === answer);
      else if (m.kind === "football") points = Number(p.pick !== guard);
      else
        points =
          guard === undefined || guard === p.pick ? 6 : Math.abs(p.pick - guard) === 1 ? 2 : 0;
    }
    p.score += points;
    return { shot: p.pick, guard: m.kind === "quiz" ? undefined : guard, points };
  });
  m.last = { round: m.round, answer, plays };
  m.players.forEach((p) => {
    delete p.pick;
    delete p.guard;
  });
  if (++m.round === rounds(m)) m.finished = at;
  else m.deadline = at + roundMs;
}
export function tick(m: Match, now: number) {
  while (m.deadline && !m.finished && now >= m.deadline) complete(m, m.deadline);
}
export function submit(
  m: Match,
  id: string,
  index: number,
  pick: number,
  guard: number | undefined,
  now: number,
) {
  tick(m, now);
  const p = m.players.find((p) => p.id === id);
  if (!p || p.left || m.finished || !m.deadline || index !== m.round || p.pick !== undefined)
    return;
  if (!Number.isInteger(pick) || pick < 0 || pick > (m.kind === "quiz" ? 3 : 2)) return;
  if (m.kind !== "quiz") {
    if (guard === undefined || !Number.isInteger(guard) || guard < 0 || guard > 2) return;
    p.guard = guard;
  }
  p.pick = pick;
  if (m.players.every((v) => v.left || v.pick !== undefined)) complete(m, now);
}
export function withdraw(m: Match, id: string, now: number) {
  const p = m.players.find((p) => p.id === id);
  if (!p || m.finished) return;
  p.left = true;
  if (m.players.filter((v) => !v.left).length < 2) m.finished = now;
  else if (m.players.every((v) => v.left || v.pick !== undefined)) complete(m, now);
}
export function snapshot(m: Match, id: string, code: string, mode: string, now: number) {
  const seat = m.players.findIndex((p) => p.id === id && !p.left);
  if (seat < 0) return null;
  const state = m.finished ? "finished" : m.deadline ? "live" : "waiting";
  const me = m.players[seat];
  const leaders = m.players.filter((p) => !p.left).sort((a, b) => b.score - a.score);
  const best = leaders.filter((p) => p.score === leaders[0].score);
  const board = m.players
    .map((p, i) => ({
      seat: i,
      name: p.name,
      score: p.score,
      ready: p.pick !== undefined,
      left: !!p.left,
    }))
    .sort((a, b) => Number(a.left) - Number(b.left) || b.score - a.score);
  return {
    seat,
    code,
    mode,
    kind: m.kind,
    state,
    board,
    round: m.round,
    total: rounds(m),
    remaining: Math.max(0, m.deadline - now),
    last: m.last,
    locked: me.pick !== undefined,
    card: state === "live" && m.kind === "quiz" ? { ...question(m).card, id: m.round } : null,
    outcome: m.finished
      ? leaders.length === 1
        ? "Won by forfeit"
        : !best.includes(me)
          ? "Defeat"
          : best.length > 1
            ? "Draw"
            : "Victory"
      : undefined,
  } as const;
}
export type Battle = NonNullable<ReturnType<typeof snapshot>>;
