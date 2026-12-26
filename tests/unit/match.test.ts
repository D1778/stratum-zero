import { it, expect } from "vitest";
import {
  begin,
  submit,
  withdraw,
  tick,
  snapshot,
  capacity,
  type Match,
} from "../../src/lib/studio/match";
import { drill } from "../../src/lib/studio/drills";
function room(kind: Match["kind"] = "quiz", count = 2) {
  const m: Match = {
    kind,
    round: 0,
    deadline: 0,
    questions: Array(5).fill([0, 50]),
    players: Array.from({ length: count }, (_, i) => ({
      id: String(i),
      name: "Player " + i,
      score: 0,
    })),
  };
  begin(m, 100);
  return m;
}
const view = (m: Match) => snapshot(m, "0", "AB", "private", 101)!;
it("keeps eight players together and rejects duplicate and stale answers", () => {
  const m = room("quiz", capacity("quiz"));
  const q = drill(0, 50),
    answer = q.card.choices.indexOf(q.answer);
  for (let i = 0; i < 7; i++) submit(m, String(i), 0, answer, undefined, 101);
  submit(m, "0", 0, (answer + 1) % 4, undefined, 102);
  expect(view(m).round).toBe(0);
  expect(view(m).board[0]).not.toHaveProperty("pick");
  expect(view(m).last).toBeUndefined();
  submit(m, "7", 0, (answer + 1) % 4, undefined, 103);
  submit(m, "0", 0, answer, undefined, 104);
  expect(m.round).toBe(1);
  expect(view(m).locked).toBe(false);
  expect(view(m).board.map((p) => p.score)).toEqual([1, 1, 1, 1, 1, 1, 1, 0]);
});
it("expires unanswered rounds at a common deadline", () => {
  const m = room();
  expect(m.deadline).toBe(25100);
  submit(m, "1", 0, 0, undefined, 25100);
  expect(m.round).toBe(1);
  expect(m.players[1].pick).toBeUndefined();
  tick(m, 125100);
  expect(view(m).outcome).toBe("Draw");
});
it("scores simultaneous kicks and saves", () => {
  const m = room("football");
  expect(capacity(m.kind)).toBe(2);
  for (let i = 0; i < 5; i++) {
    submit(m, "0", i, 1, 0, 101 + i);
    expect(view(m).board[0]).not.toHaveProperty("guard");
    submit(m, "1", i, 0, 2, 101 + i);
  }
  expect(view(m).outcome).toBe("Victory");
  expect(m.players.map((p) => p.score)).toEqual([5, 0]);
});
it("scores six deliveries from both bowling lines", () => {
  const m = room("cricket");
  expect(capacity(m.kind)).toBe(2);
  for (let i = 0; i < 6; i++) {
    submit(m, "0", i, i % 3, 1, 101 + i);
    submit(m, "1", i, 1, 0, 101 + i);
  }
  expect(m.players.map((p) => p.score)).toEqual([16, 36]);
  expect(view(m).outcome).toBe("Defeat");
});
it("releases waiting players on withdrawal", () => {
  const m = room("quiz", 3);
  submit(m, "0", 0, 1, undefined, 101);
  submit(m, "1", 0, 1, undefined, 101);
  withdraw(m, "2", 102);
  expect(m.round).toBe(1);
  withdraw(m, "1", 103);
  expect(view(m).outcome).toBe("Won by forfeit");
});
