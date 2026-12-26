import { describe, it, expect } from "vitest";
import { progression, trackCount } from "../../src/lib/studio/common";
import { problems, publicTask, hiddenInputs, examples } from "../../src/lib/studio/problems";
import { judge } from "../../src/lib/studio/judge";
import { drill } from "../../src/lib/studio/drills";
describe("Studio", () => {
  it("keeps reference answers and hints on the server", () => {
    expect(new Set(problems.map((p) => p.slug)).size).toBe(problems.length);
    expect(problems.filter((p) => !p.variant)).toHaveLength(52);
    const patterns = new Set<string>();
    let seed = 527;
    const inputs = Array.from({ length: 96 }, (_, i) =>
      Array.from(
        { length: 1 + (i % 17) },
        () =>
          ((seed = (seed * 16807) % 2147483647) % ((i % 19) + 3)) -
          Math.floor(((i % 19) + 3) / 2),
      ),
    );
    for (const p of problems) {
      const visible = publicTask(p);
      const results = [...examples, ...hiddenInputs, ...inputs].map((a) => p.solve(a));
      expect(new Set(results).size, p.name).toBeGreaterThan(1);
      expect(patterns.has(results.join()), p.name).toBe(false);
      patterns.add(results.join());
      expect(visible).not.toHaveProperty("hint");
      expect(visible).not.toHaveProperty("solve");
      for (const input of hiddenInputs) expect(Number.isSafeInteger(p.solve(input))).toBe(true);
    }
  });
  it("has exactly one selectable answer per drill", () => {
    for (let id = 0; id < trackCount; id++) {
      const d = drill(id);
      expect(new Set(d.card.choices).size).toBe(4);
      expect(d.card.choices).toContain(d.answer);
      expect(d.card).not.toHaveProperty("answer");
    }
  });
  it("scores once per active day across a year boundary", () => {
    expect(
      progression(
        500,
        ["2026-12-30", "2026-12-31", "2026-12-31"],
        new Date("2027-01-01T01:00:00Z"),
      ).streak,
    ).toBe(2);
  });
  it("runs an ordered batch and keeps submissions independent", async () => {
    const cases = [[2, 3], [0], [-2, 2], [100]];
    const code = "function solve(a){return 0}";
    const result = await judge(problems[0], code, "javascript", false, cases);
    expect(result.total).toBe(4);
    expect(result.passed).toBe(2);
    expect(result.cases.map((c) => c.input)).toEqual(cases);
    expect(result.cases.map((c) => c.expected)).toEqual([5, 0, 0, 100]);
    const submitted = await judge(problems[0], code, "javascript", true, cases);
    expect(submitted.cases.map((c) => c.input)).toEqual(examples);
    expect(submitted.total).toBeGreaterThan(cases.length);
  });
  it("runs in a bounded guest without host APIs", async () => {
    const solve = (code: string) => judge(problems[0], code, "javascript", true);
    const good = await solve("function solve(a){return a.reduce((x,y)=>x+y,0)}");
    expect(good.verdict).toBe("Accepted");
    expect(good.cases).toHaveLength(2);
    expect(good.total).toBeGreaterThan(10);
    expect((await solve("function solve(){return 0}")).verdict).toBe("Wrong answer");
    expect((await solve("function solve(){return process.version}")).verdict).toBe(
      "Execution error",
    );
    expect((await solve("function solve(){while(true){}}")).verdict).toBe(
      "Time limit exceeded",
    );
  }, 10000);
});
