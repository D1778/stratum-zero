export type Tier = "low" | "medium" | "high";
export const budgets = {
  low: { cap: 500, dpr: 1.5 },
  medium: { cap: 1000, dpr: 2 },
  high: { cap: 2000, dpr: 2 },
};
export const duration = 1700;
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function quality(width: number, cores: number, saveData: boolean): Tier {
  return width < 768 || cores <= 4 || saveData ? "low" : cores >= 8 ? "high" : "medium";
}
export function frameBudget(
  tier: Tier,
  slow: number,
  frameMs: number,
): { tier: Tier; slow: number } {
  const count = frameMs > 22 ? slow + 1 : 0;
  if (count < 10) return { tier, slow: count };
  return { tier: tier === "high" ? "medium" : "low", slow: 0 };
}
export function geometry(ms: number, width: number, height: number) {
  const u = clamp((ms - 250) / 1100);
  const progress = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const radius = 8 + (Math.hypot(width, height) * 0.5 + 32) * progress;
  return {
    radius,
    clip: ms < 250 ? 0 : radius - 6,
    progress,
    fade: 1 - clamp((ms - 1350) / 350),
  };
}
export function edge(radius: number, a: number, t: number) {
  const noise =
    0.6 * Math.sin(5 * a - t * 0.004) +
    0.28 * Math.sin(9 * a + t * 0.006) +
    0.12 * Math.sin(17 * a - t * 0.008);
  return radius * (1 + 0.025 * noise);
}
export function sparkColor(p: number) {
  return p < 0.45 ? "#00e0b8" : p < 0.8 ? "#0096ff" : p < 0.95 ? "#0b6e4f" : "#e4fffb";
}
