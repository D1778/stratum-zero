import { it, expect } from "vitest";
import {
  createTrap,
  advance,
  view,
  clues,
  type Trap,
  type Move,
} from "../../src/lib/game/trap";
const initial = createTrap("11111111-1111-4111-8111-111111111111", 0, 0);
const move = (t: Trap, value: string, kind: Move["kind"] = "answer") => ({
  id: t.id,
  revision: t.revision,
  kind,
  value,
});
it("can escape every circuit with exactly one relay solution", () => {
  for (let seed = 0; seed < 1000; seed++) {
    let t = { ...initial, seed };
    const c = clues(seed);
    const key = c.digits.reduce((a, n, i) => a + n * (i + 2), 0);
    const valid = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, "0")).filter(
      ([a, b, c, d]) =>
        a !== b &&
        a === c &&
        Number(d) === key % 2 &&
        [a, b, c, d].filter((x) => x === "1").length === 2,
    );
    expect(valid).toEqual([c.switches]);
    const cells = [...valid[0]].flatMap((b, i) => (b === "1" ? [i + 1] : []));
    const pin = [String(key)[0], cells[0], String(key)[1], cells[1]].reverse().join("");
    for (const v of [String(key), valid[0], pin, "vent"]) t = advance(t, move(t, v), 100);
    expect(t.finished).toBe(100);
  }
});
it("keeps answers private, rejects late and repeated moves", () => {
  expect(view(initial, 0)).toMatchObject({ key: null, cells: null, hint: null });
  const m = move(initial, "99");
  const t = advance(initial, m, 100);
  expect(t.until).toBe(450000);
  expect(advance(t, m, 101)).toBe(t);
  expect(advance(initial, m, 480000)).toBe(initial);
  expect(advance(t, { ...move(t, "18"), id: "old" }, 102)).toBe(t);
});
it("charges once per hint and allows recovery from a decoy", () => {
  const t = { ...initial, step: 3 };
  const h = advance(t, move(t, "", "hint"), 10);
  expect(h.until).toBe(465000);
  expect(advance(h, move(h, "", "hint"), 11)).toBe(h);
  const lost = advance(h, move(h, "door"), 20);
  expect(lost.until).toBe(405000);
  const won = advance(lost, move(lost, "vent"), 30);
  expect(view(won, 500000).remaining).toBe(404970);
  expect(advance(won, move(won, "door"), 40)).toBe(won);
});
