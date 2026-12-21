export const levels = [
  {
    id: 1,
    numeral: "I",
    name: "Surface",
    difficulty: "Easy",
    basePoints: 10,
    timeMultiplier: 1,
  },
  {
    id: 2,
    numeral: "II",
    name: "Core",
    difficulty: "Medium",
    basePoints: 20,
    timeMultiplier: 0.85,
  },
  {
    id: 3,
    numeral: "III",
    name: "Abyss",
    difficulty: "Hard",
    basePoints: 30,
    timeMultiplier: 0.7,
  },
] as const;

export type Level = (typeof levels)[number];

export const LEVEL_COOKIE = "sz_level";

export function readLevel(value: unknown) {
  return levels.find((level) => String(level.id) === value);
}
