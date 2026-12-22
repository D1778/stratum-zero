import { describe, it, expect } from "vitest";
import {
  difficultyFor,
  normalized,
  redemption,
  settings,
  snippets,
  targets,
  validateResult,
  winningScore,
} from "@/lib/game/minigame-rules";
import { bugStream, pairs } from "@/lib/game/bug-lines";

describe("mini-games", () => {
  it.each([
    [1, 60, 30, 10],
    [2, 30, 50, 20],
    [3, 10, 40, 50],
  ])("weights all 100 draws for level %i", (level, easy, medium, hard) => {
    const rolls = Array.from({ length: 100 }, (_, i) => difficultyFor(level, i));
    expect(["easy", "medium", "hard"].map((d) => rolls.filter((v) => d === v).length)).toEqual([
      easy,
      medium,
      hard,
    ]);
  });
  const result = { won: false, score: 0, durationMs: 3000 };
  it.each([
    [2999, 3000, false],
    [3000, 3000, true],
    [3000, 8000, true],
    [3000, 8001, false],
    [90000, 89000, true],
    [90001, 90000, false],
    [89999, 90001, false],
    [20000, 14999, false],
  ] as const)("validates %i against %i", (durationMs, elapsed, expected) => {
    expect(validateResult({ ...result, durationMs }, elapsed, false)).toBe(expected);
  });
  it("blocks replays, invalid scores, fractions and extra fields", () => {
    expect(validateResult(result, 3000, true)).toBe(false);
    for (const change of [
      { won: "false" },
      { score: -1 },
      { score: 2.5 },
      { score: 101 },
      { points: 15 },
      { durationMs: 3333.4 },
    ]) {
      expect(validateResult({ ...result, ...change }, 3000, false)).toBe(false);
    }
  });
  it("settles the last question and the final life only after the run", () => {
    expect(redemption(1, 1, 3, true)).toEqual({ lives: 3, status: "active", points: 5 });
    expect(redemption(3, 10, 1, true)).toEqual({ lives: 1, status: "completed", points: 15 });
    expect(redemption(2, 10, 2, false)).toEqual({ lives: 1, status: "completed", points: 0 });
    expect(redemption(2, 10, 1, false)).toEqual({ lives: 0, status: "collapsed", points: 0 });
  });
  it("draws three distinct nonzero targets with valid bit widths", () => {
    for (const d of ["easy", "medium", "hard"] as const) {
      for (let i = 0; i < 32; i++) {
        const trial = targets(i, d);
        expect(new Set(trial).size).toBe(3);
        expect(trial).toEqual(targets(i, d));
        expect(trial.every((n) => n > 0 && n < 2 ** settings[d].bits)).toBe(true);
      }
    }
  });
  it("contains 60 paired examples and always has enough reachable bugs", () => {
    expect(pairs.JavaScript.length + pairs.Python.length).toBe(60);
    const stream = bugStream(42);
    expect(stream).toEqual(bugStream(42));
    expect(stream).not.toEqual(bugStream(43));
    for (const config of Object.values(settings)) {
      expect(
        stream.slice(0, Math.floor((config.speed * 45) / 64)).filter((v) => v.bug).length,
      ).toBeGreaterThanOrEqual(config.hits);
    }
  });
  it("keeps indentation, line breaks and case significant", () => {
    expect(normalized("  A  \r\nb   ")).toBe("  A\nb");
    expect(normalized("a\n")).not.toBe("a");
    for (const d of ["easy", "medium", "hard"] as const) {
      for (const text of snippets[d]) {
        expect(text.split("\n")).toHaveLength(settings[d].lines);
        expect(text.length).toBeLessThanOrEqual({ easy: 30, medium: 60, hard: 100 }[d]);
      }
      expect(winningScore("bug-smash", d, 42)).toBe(settings[d].hits);
    }
  });
});
