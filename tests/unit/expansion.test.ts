import { it, expect } from "vitest";
import { move, status, initial, rack, strike } from "../../src/lib/studio/board";
import { begin, snapshot, submit, raceWin, tick, type Match } from "../../src/lib/studio/match";
import { wallet } from "../../src/lib/studio/rewards";
function game(variant: Match["variant"]) {
  const m: Match = {
    kind: "quiz",
    variant,
    players: ["a", "b", "c"].map((id) => ({ id, name: id, score: 0 })),
    round: 0,
    deadline: 0,
    questions: Array(7).fill([0, 50]),
  };
  begin(m, 100, 0);
  return m;
}
it("finishes a typing race once", () => {
  const m = game("typing");
  raceWin(m, "b", 200);
  raceWin(m, "c", 300);
  expect(m.players.map((p) => p.score)).toEqual([0, 1, 0]);
  expect(snapshot(m, "b", "r", "m", 301)?.outcome).toBe("Victory");
});
it("eliminates slowest tied player and ends with one survivor", () => {
  const m = game("royale");
  for (const [i, id] of ["a", "b", "c"].entries()) submit(m, id, 0, 0, 101 + i);
  expect(m.players[2].out).toBe(true);
  tick(m, 30000);
  expect(m.finished).toBeTruthy();
});
it("does not credit multiplayer or double count a purchased frame", () => {
  const now = new Date("2026-12-27T10:00:00Z");
  const w = wallet(
    [
      { kind: "solve", slug: "p1", points: 100, createdAt: now },
      { kind: "cosmetic", slug: "1", points: 0, createdAt: now },
    ],
    now,
  );
  expect(w.credits).toBe(5);
  expect(w.monthly).toBe(100);
});
it("applies cricket timing without giving the bowler batting points", () => {
  const m = game("classic");
  m.players.pop();
  m.kind = "cricket";
  m.first = 0;
  submit(m, "a", 0, 3, 200);
  submit(m, "b", 0, 0, 201);
  expect(m.players.map((p) => p.score)).toEqual([4, 0]);
});
it("checks blocked paths and mate", () => {
  expect(move(initial, 56, 32)).toBeNull();
  let s = initial;
  for (const [a, b] of [
    [53, 45],
    [12, 28],
    [54, 38],
    [3, 39],
  ])
    s = move(s, a, b)!;
  expect(status(s)).toBe("Checkmate");
});
it("simulates a carrom break without moving the input rack", () => {
  const a = rack(),
    b = strike(a, 0, 50, 0, 90);
  expect(b.frames.length).toBeGreaterThan(10);
  expect(a).toEqual(rack());
  expect(b.rest).not.toEqual(a);
});
