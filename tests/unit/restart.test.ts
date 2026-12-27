import { expect, it } from "vitest";
import { canStart, restartCost, restartInput } from "../../src/lib/game/restart";
const run = { sprintId: "00000000-0000-4000-8000-000000000001", attempted: 4 };
it("requires confirmation for the exact sprint and question count", () => {
  expect(canStart(null)).toBe(true);
  expect(canStart(run)).toBe(false);
  expect(canStart(run, run)).toBe(true);
  expect(canStart(run, { ...run, attempted: 3 })).toBe(false);
  expect(canStart(null, run)).toBe(false);
  expect(canStart({ ...run, sprintId: "another" }, run)).toBe(false);
});
it("charges one per answer, never accepts client scores", () => {
  for (const n of [0, 1, 4, 10]) expect(restartCost(n)).toBe(n);
  for (const attempted of [-1, 11, 2.5])
    expect(restartInput.safeParse({ ...run, attempted }).success).toBe(false);
  expect(restartInput.safeParse({ ...run, score: 0 }).success).toBe(false);
});
