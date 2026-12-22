export function tier(completed: boolean, correct: number) {
  return !completed
    ? null
    : correct >= 9
      ? "gold"
      : correct >= 7
        ? "silver"
        : correct >= 5
          ? "bronze"
          : null;
}
type Context = {
  completed: boolean;
  level: number;
  correct: number;
  hints: number;
  debugStreak: number;
  wins: number;
  fast: number;
};
// User badge uniqueness is enforced by the database.
export function evaluateBadges(c: Context) {
  const keys: string[] = [];
  if (c.completed) keys.push("first-descent");
  if (c.completed && c.correct === 10 && !c.hints) keys.push("flawless");
  if (c.debugStreak >= 5) keys.push("bug-slayer");
  if (c.wins >= 3) keys.push("comeback");
  if (c.completed && c.level === 3) keys.push("abyss-walker");
  if (c.fast >= 5) keys.push("lightspeed");
  return keys;
}
