import { drill } from "./drills";
export const variants = ["classic", "royale", "typing", "code", "debug"] as const;
export type Variant = (typeof variants)[number];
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

  left?: boolean;
  out?: boolean;
  answeredAt?: number;
};
export type Match = {
  kind: Format;
  variant?: Variant;
  challenge?: { name: string; prompt: string; starter: string };
  toss?: number;
  first?: number;
  players: Seat[];
  questions: [number, number][];
  round: number;
  deadline: number;
  finished?: number;
  last?: {
    attacker?: number;
    round: number;
    answer?: number;
    plays: { shot?: number; guard?: number; points: number }[];
  };
};
export function rounds(m: Match) {
  if (m.variant === "typing" || m.variant === "code" || m.variant === "debug") return 1;
  return m.variant === "royale" ? 7 : m.kind === "quiz" ? 5 : m.kind === "cricket" ? 12 : 10;
}

export function begin(m: Match, now: number, coin: number) {
  if (m.deadline || m.players.length < 2 || m.finished) return;
  if (m.kind !== "quiz") {
    m.toss = coin;
    m.round = -1;
  }
  m.deadline = now + (m.variant === "typing" ? 60000 : m.challenge ? 180000 : roundMs);
}
function choose(m: Match, first: number, now: number) {
  m.first = first;
  m.round = 0;
  m.deadline = now + roundMs;
}
function attacker(m: Match) {
  return ((m.first ?? 0) + m.round) % 2;
}
function question(m: Match) {
  return drill(...m.questions[m.round]);
}
export function raceWin(m: Match, id: string, now: number) {
  const p = m.players.find((p) => p.id === id && !p.left);
  if (
    !m.finished &&
    m.deadline &&
    now < m.deadline &&
    p &&
    (m.challenge || m.variant === "typing")
  ) {
    p.score = 1;
    m.finished = now;
  }
}
function complete(m: Match, at: number) {
  if (m.challenge || m.variant === "typing") {
    m.finished = at;
    return;
  }

  if (m.round === -1) {
    choose(m, m.toss!, at);
    return;
  }
  const answer = m.kind === "quiz" ? question(m).answer : undefined;
  const plays = m.players.map((p, i) => {
    const attacking = m.kind === "quiz" || i === attacker(m);
    const defense = m.kind !== "quiz" && attacking ? m.players[1 - i].pick : undefined;
    const guard = defense === undefined ? undefined : defense % 3;
    let points = 0;
    if (attacking && !p.left && p.pick !== undefined) {
      if (m.kind === "quiz") points = Number(question(m).card.choices[p.pick] === answer);
      else if (m.kind === "football") points = Number(p.pick !== guard);
      else
        points =
          guard === undefined || defense === p.pick
            ? 6
            : guard === p.pick % 3
              ? 4
              : Math.abs((p.pick % 3) - guard) === 1
                ? 2
                : 0;
    }
    p.score += points;
    return {
      shot:
        attacking && p.pick !== undefined
          ? m.kind === "quiz"
            ? p.pick
            : p.pick % 3
          : undefined,
      guard: m.kind === "quiz" ? undefined : guard,
      points,
    };
  });
  m.last = {
    attacker: m.kind === "quiz" ? undefined : attacker(m),
    round: m.round,
    answer,
    plays,
  };
  m.players.forEach((p) => {
    delete p.pick;
  });
  if (m.variant === "royale") {
    const alive = m.players
      .filter((p) => !p.left && !p.out)
      .sort(
        (a, b) => a.score - b.score || (b.answeredAt ?? Infinity) - (a.answeredAt ?? Infinity),
      );
    if (alive.length > 1) alive[0].out = true;
    if (alive.length <= 2) m.finished = at;
    m.players.forEach((p) => delete p.answeredAt);
  }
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

  now: number,
) {
  tick(m, now);
  const p = m.players.find((p) => p.id === id);
  if (
    m.challenge ||
    m.variant === "typing" ||
    !p ||
    p.out ||
    p.left ||
    m.finished ||
    !m.deadline ||
    index !== m.round ||
    p.pick !== undefined
  )
    return;
  if (
    !Number.isInteger(pick) ||
    pick < 0 ||
    pick > (m.kind === "quiz" ? 3 : m.kind === "cricket" ? 8 : 2)
  )
    return;
  if (m.round === -1) {
    if (p === m.players[m.toss!] && pick <= 1)
      choose(m, pick === 0 ? m.toss! : 1 - m.toss!, now);
    return;
  }
  p.pick = pick;
  if (m.variant === "royale") p.answeredAt = now;
  if (m.players.every((v) => v.left || v.out || v.pick !== undefined)) complete(m, now);
}
export function withdraw(m: Match, id: string, now: number) {
  const p = m.players.find((p) => p.id === id);
  if (!p || m.finished) return;
  p.left = true;
  if (m.players.filter((v) => !v.left && !v.out).length < 2) m.finished = now;
  else if (m.players.every((v) => v.left || v.out || v.pick !== undefined)) complete(m, now);
}
export function snapshot(m: Match, id: string, code: string, mode: string, now: number) {
  const seat = m.players.findIndex((p) => p.id === id && !p.left);
  if (seat < 0) return null;
  const state = m.finished ? "finished" : m.deadline ? "live" : "waiting";
  const me = m.players[seat];
  const leaders = m.players.filter((p) => !p.left && !p.out).sort((a, b) => b.score - a.score);
  const best = leaders.filter((p) => p.score === leaders[0].score);
  const board = m.players
    .map((p, i) => ({
      seat: i,
      name: p.name,
      score: p.score,
      ready: p.pick !== undefined,
      left: !!p.left,
      out: !!p.out,
    }))
    .sort(
      (a, b) =>
        Number(a.left) - Number(b.left) || Number(a.out) - Number(b.out) || b.score - a.score,
    );
  return {
    seat,
    variant: m.variant ?? "classic",
    eliminated: !!me.out,
    challenge: state === "live" ? m.challenge : undefined,
    code,
    mode,
    kind: m.kind,
    state,
    board,
    round: m.round,
    total: rounds(m),
    toss: m.toss,
    attacker: m.kind !== "quiz" && m.round >= 0 ? attacker(m) : undefined,
    remaining: Math.max(0, m.deadline - now),
    last: m.last,
    locked: me.pick !== undefined,
    card:
      state === "live" && !m.challenge && m.kind === "quiz"
        ? { ...question(m).card, id: m.round }
        : null,
    outcome: m.finished
      ? me.out
        ? "Eliminated"
        : m.variant === "royale" && leaders.length === 1
          ? "Victory"
          : leaders.length === 1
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
