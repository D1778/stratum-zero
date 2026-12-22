import { z } from "zod";
import { outcome } from "./rules";
import { scoreAnswer } from "./scoring";

export const gameKeys = ["binary-blitz", "bug-smash", "type-sprint"] as const;
export type GameKey = (typeof gameKeys)[number];
export type MiniGameDifficulty = "easy" | "medium" | "hard";
export const RUN_WINDOW = 90000;
export const MIN_DURATION = 3000;
export const resultSchema = z.strictObject({
  won: z.boolean(),
  score: z.int().min(0).max(100),
  durationMs: z.int().min(MIN_DURATION).max(RUN_WINDOW),
});
export type GameResult = z.infer<typeof resultSchema>;
export type GameRun = {
  runId: string;
  gameKey: GameKey;
  difficulty: MiniGameDifficulty;
  seed: number;
  startedAt: number;
  serverNow: number;
  won: boolean | null;
  redemptionPoints: number;
};
export const settings = {
  easy: { bits: 4, round: 20, speed: 40, hits: 5, seconds: 25, lines: 1 },
  medium: { bits: 6, round: 18, speed: 60, hits: 7, seconds: 30, lines: 2 },
  hard: { bits: 8, round: 15, speed: 85, hits: 9, seconds: 35, lines: 3 },
} as const;

// Integer percentiles 0 through 99. The boundaries are cumulative.
export function difficultyFor(level: number, roll: number): MiniGameDifficulty {
  const [easy, medium] = [
    [60, 90],
    [30, 80],
    [10, 50],
  ][level - 1];
  return roll < easy ? "easy" : roll < medium ? "medium" : "hard";
}

export function validateResult(result: unknown, elapsed: number, finished: boolean) {
  const parsed = resultSchema.safeParse(result);
  if (finished || elapsed < 0 || elapsed > RUN_WINDOW || !parsed.success) return false;
  return Math.abs(parsed.data.durationMs - elapsed) <= 5000;
}

export function redemption(level: number, position: number, lives: number, won: boolean) {
  return {
    ...outcome(position, lives, false, won),
    points: scoreAnswer(level, false, 0, 0, 1, false, won).points,
  };
}

// Reproducible, non-cryptographic sequence for the board drawn from a server seed.
export function sequence(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function targets(seed: number, difficulty: MiniGameDifficulty) {
  const random = sequence(seed),
    max = (1 << settings[difficulty].bits) - 1;
  const choices = Array.from({ length: max }, (_, i) => i + 1);
  return Array.from(
    { length: 3 },
    () => choices.splice(Math.floor(random() * choices.length), 1)[0],
  );
}

export const snippets = {
  easy: [
    "const sum = a + b;",
    "print('Hello, world!')",
    "return items.length;",
    "let ready = count > 0;",
    "total = price * qty",
    "const id = user.id;",
  ],
  medium: [
    "for i in range(3):\n    print(i * i)",
    "const top = stack.pop();\nreturn top ?? 0;",
    "if score >= 10:\n    level += 1",
    "const ids = rows.map(r => r.id);\nreturn ids;",
    "names = sorted(users)\nprint(names[0])",
  ],
  hard: [
    "function double(n) {\n  return n * 2;\n}",
    "for name in names:\n    if name.startswith('A'):\n        print(name)",
    "def is_even(n):\n    result = n % 2 == 0\n    return result",
    "const log = (key) => {\n  console.log(data[key]);\n};",
    "if enabled and ready:\n    queue.append(task)\n    count += 1",
  ],
};
export function snippet(seed: number, difficulty: MiniGameDifficulty) {
  const list = snippets[difficulty];
  return list[Math.floor(sequence(seed)() * list.length)];
}
export function normalized(text: string) {
  return text.replace(/\r\n?/g, "\n").replace(/ +$/gm, "");
}
export function winningScore(game: GameKey, difficulty: MiniGameDifficulty, seed: number) {
  switch (game) {
    case "binary-blitz":
      return 3;
    case "bug-smash":
      return settings[difficulty].hits;
    case "type-sprint":
      return snippet(seed, difficulty).length;
  }
}
