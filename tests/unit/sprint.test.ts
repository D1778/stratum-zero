import { describe, it, expect } from "vitest";
import { timing, timeLimit, outcome } from "@/lib/game/rules";
import { scoreAnswer } from "@/lib/game/scoring";
import { tier, evaluateBadges } from "@/lib/game/badges";
import { allowRequest } from "@/lib/game/rate-limit";

describe("Server scoring", () => {
  it.each([
    [1, 0, 1000, false, 15],
    [1, 1, 0, false, 10],
    [2, 2, 600, false, 39],
    [2, 2, 600, true, 34],
    [2, 4, 1000, false, 45],
    [2, 5, 1000, false, 60],
    [3, 6, 1000, true, 82],
    [1, 0, 0, true, 7],
  ] as const)(
    "level %i, previous streak %i, remaining %i, hint %s",
    (level, streak, ms, hint, points) => {
      expect(scoreAnswer(level, true, streak, ms, 1000, hint)).toEqual({
        points,
        streak: streak + 1,
      });
    },
  );
  it.each([1, 2, 3])("resets the streak for level %i even after redemption", (level) => {
    expect(scoreAnswer(level, false, 9, 0, 1000, true)).toEqual({ points: 0, streak: 0 });
    expect(scoreAnswer(level, false, 9, 0, 1000, true, true)).toEqual({
      points: level * 5,
      streak: 0,
    });
  });
  it.each([
    [1, 3, true, false, 3, "active"],
    [9, 3, false, false, 2, "active"],
    [9, 1, false, false, 0, "collapsed"],
    [10, 1, false, true, 1, "completed"],
    [10, 1, false, false, 0, "collapsed"],
    [10, 2, false, false, 1, "completed"],
    [10, 1, true, false, 1, "completed"],
  ] as const)("applies lives and completion %#", (n, l, ok, win, lives, status) => {
    expect(outcome(n, l, ok, win)).toEqual({ lives, status });
  });
});
describe("Server clock", () => {
  it.each([
    [1, 30, 45, 60, 90],
    [2, 26, 38, 51, 77],
    [3, 21, 31, 42, 63],
  ])("multiplies and rounds level %i", (level, ...times) => {
    expect(
      (["mcq", "output_prediction", "debugging", "case_study"] as const).map((t) =>
        timeLimit(level, t),
      ),
    ).toEqual(times.map((v) => v * 1000));
  });
  it.each([
    [0, 30000, false],
    [2500, 30000, false],
    [14500, 18000, false],
    [32500, 0, false],
    [34500, 0, false],
    [34501, 0, true],
  ] as const)("elapsed %i ms", (ms, remainingMs, timedOut) => {
    expect(timing(1000, 1000 + ms, 30000)).toMatchObject({ remainingMs, timedOut });
  });
  it("allows ten requests per window independently for each user and action", () => {
    for (let i = 0; i < 10; i++) expect(allowRequest("u/next", i)).toBe(true);
    expect(allowRequest("u/next", 9999)).toBe(false);
    expect(allowRequest("v/next", 9999)).toBe(true);
    expect(allowRequest("u/hint", 9999)).toBe(true);
    expect(allowRequest("u/next", 10000)).toBe(true);
  });
});
describe("Sprint awards", () => {
  it.each([
    [4, null],
    [5, "bronze"],
    [6, "bronze"],
    [7, "silver"],
    [8, "silver"],
    [9, "gold"],
    [10, "gold"],
  ] as const)("tier at %i correct", (n, award) => {
    expect(tier(true, n)).toBe(award);
    expect(tier(false, n)).toBeNull();
  });
  const base = {
    completed: false,
    level: 1,
    correct: 0,
    hints: 0,
    debugStreak: 0,
    wins: 0,
    fast: 0,
  };
  it.each([
    [{ completed: true }, "first-descent"],
    [{ completed: true, level: 3 }, "abyss-walker"],
    [{ completed: true, correct: 10 }, "flawless"],
    [{ debugStreak: 5 }, "bug-slayer"],
    [{ wins: 3 }, "comeback"],
    [{ fast: 5 }, "lightspeed"],
  ] as const)("awards %j for the right conditions", (extra, key) => {
    expect(evaluateBadges({ ...base, ...extra })).toContain(key);
    expect(evaluateBadges(base)).not.toContain(key);
  });
  it("rejects near misses", () => {
    expect(
      evaluateBadges({
        ...base,
        completed: true,
        level: 2,
        correct: 10,
        hints: 1,
        fast: 4,
        debugStreak: 4,
        wins: 2,
      }),
    ).toEqual(["first-descent"]);
  });
});
