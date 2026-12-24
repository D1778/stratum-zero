import { levels } from "./levels";
export function scoreAnswer(
  level: number,
  correct: boolean,
  previousStreak: number,
  remainingMs: number,
  limitMs: number,
  hintUsed: boolean,
  redeemed = false,
) {
  const base = levels[level - 1].basePoints;
  if (!correct) return { points: redeemed ? Math.round(base * 0.5) : 0, streak: 0 };
  const streak = previousStreak + 1;
  const bonus = Math.round((base * 0.5 * remainingMs) / limitMs);
  const mult = streak >= 6 ? 2 : streak >= 3 ? 1.5 : 1;
  const penalty = hintUsed ? Math.round(base * 0.25) : 0;
  return { streak, points: Math.max(0, Math.round((base + bonus) * mult) - penalty) };
}
