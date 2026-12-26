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
  begin(m, 100, 0);
  return m;
}
const view = (m: Match) => snapshot(m, "0", "AB", "private", 101)!;
it("keeps eight players together and rejects duplicate and stale answers", () => {
  const m = room("quiz", capacity("quiz"));
  const q = drill(0, 50),
    answer = q.card.choices.indexOf(q.answer);
  for (let i = 0; i < 7; i++) submit(m, String(i), 0, answer, 101);
  submit(m, "0", 0, (answer + 1) % 4, 102);
  expect(view(m).round).toBe(0);
  expect(view(m).board[0]).not.toHaveProperty("pick");
  expect(view(m).last).toBeUndefined();
  submit(m, "7", 0, (answer + 1) % 4, 103);
  submit(m, "0", 0, answer, 104);
  expect(m.round).toBe(1);
  expect(view(m).locked).toBe(false);
  expect(view(m).board.map((p) => p.score)).toEqual([1, 1, 1, 1, 1, 1, 1, 0]);
});
it("expires unanswered rounds at a common deadline", () => {
  const m = room();
  expect(m.deadline).toBe(25100);
  submit(m, "1", 0, 0, 25100);
  expect(m.round).toBe(1);
  expect(m.players[1].pick).toBeUndefined();
  tick(m, 125100);
  expect(view(m).outcome).toBe("Draw");
});

it("only the toss winner chooses, and roles alternate on each kick", () => {
  const m = room("football");
  expect(capacity(m.kind)).toBe(2);
  submit(m, "1", -1, 0, 102);
  expect(m.round).toBe(-1);
  submit(m, "0", -1, 1, 103);
  expect(view(m).attacker).toBe(1);
  submit(m, "0", -1, 0, 104);
  expect(view(m).attacker).toBe(1);
  for (let i = 0; i < 10; i++) {
    expect(view(m).attacker).toBe(1 - (i % 2));
    submit(m, "0", i, 0, 105 + i);
    expect(view(m).board[0]).not.toHaveProperty("pick");
    submit(m, "1", i, i % 2, 105 + i);
  }
  expect(m.players.map((p) => p.score)).toEqual([5, 0]);
  expect(view(m).outcome).toBe("Victory");
});
it("alternates six deliveries each after a toss timeout", () => {
  const m = room("cricket");
  expect(capacity(m.kind)).toBe(2);
  tick(m, 25100);
  expect(view(m).attacker).toBe(0);
  for (let i = 0; i < 12; i++) {
    expect(view(m).attacker).toBe(i % 2);
    submit(m, "1", i, 0, 25101 + i);
    submit(m, "0", i, i % 2, 25101 + i);
  }
  expect(m.players.map((p) => p.score)).toEqual([36, 12]);
  expect(view(m).state).toBe("finished");
});
it("lets the guest choose to bat and swaps roles on a missed ball", () => {
  const m = room("cricket");
  m.toss = 1;
  submit(m, "1", -1, 0, 102);
  expect(view(m).attacker).toBe(1);
  submit(m, "0", 0, 1, 103);
  tick(m, 25102);
  expect(view(m).attacker).toBe(0);
  expect(m.players.map((p) => p.score)).toEqual([0, 0]);
});
it("releases waiting players on withdrawal", () => {
  const m = room("quiz", 3);
  submit(m, "0", 0, 1, 101);
  submit(m, "1", 0, 1, 101);
  withdraw(m, "2", 102);
  expect(m.round).toBe(1);
  withdraw(m, "1", 103);
  expect(view(m).outcome).toBe("Won by forfeit");
});
