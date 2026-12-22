import { describe, expect, it } from "vitest";
import {
  budgets,
  edge,
  frameBudget,
  geometry,
  quality,
  sparkColor,
  type Tier,
} from "@/components/portal/physics";

describe("portal", () => {
  it.each([
    [1440, 900],
    [390, 844],
  ])("shares the radius at %i × %i", (w, h) => {
    const end = Math.hypot(w, h) / 2 + 40;
    expect(geometry(0, w, h).clip).toBe(0);
    expect(geometry(250, w, h).radius).toBe(8);
    expect(geometry(800, w, h).radius).toBeCloseTo((8 + end) / 2);
    expect(geometry(1350, w, h).radius).toBeCloseTo(end);
    expect(geometry(1700, w, h).fade).toBe(0);
    expect(geometry(700, w, h).clip).toBeGreaterThan(100);
    let last = 0;
    for (let t = 250; t <= 1700; t += 10) {
      const { radius, clip } = geometry(t, w, h);
      expect(clip).toBeCloseTo(radius - 6);
      expect(radius).toBeGreaterThanOrEqual(last);
      expect(Math.abs(edge(radius, t / 10, t) / radius - 1)).toBeLessThanOrEqual(0.025);
      last = radius;
    }
  });

  it("prioritizes narrow displays, data saver and low core counts", () => {
    expect(budgets[quality(767, 16, false)]).toEqual({ cap: 500, dpr: 1.5 });
    expect(quality(1440, 4, false)).toBe("low");
    expect(quality(1440, 8, true)).toBe("low");
    expect(quality(768, 6, false)).toBe("medium");
    expect(quality(1440, 8, false)).toBe("high");
  });

  it("drops one tier after ten consecutive slow frames", () => {
    let state: { tier: Tier; slow: number } = { tier: "high", slow: 0 };
    for (let i = 0; i < 9; i++) state = frameBudget(state.tier, state.slow, 23);
    expect(state).toEqual({ tier: "high", slow: 9 });
    expect(frameBudget(state.tier, state.slow, 22).slow).toBe(0);
    expect(frameBudget(state.tier, state.slow, 23)).toEqual({ tier: "medium", slow: 0 });
    expect(frameBudget("medium", 9, 30).tier).toBe("low");
    expect(frameBudget("low", 9, 50).tier).toBe("low");
  });

  it("reserves 45, 35, 15 and 5 percent of spawns for each colour", () => {
    const colours = Array.from({ length: 100 }, (_, i) => sparkColor(i / 100));
    expect([...new Set(colours)].map((c) => colours.filter((v) => c === v).length)).toEqual([
      45, 35, 15, 5,
    ]);
  });
});
