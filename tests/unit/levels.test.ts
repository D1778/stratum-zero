import { describe, expect, it } from "vitest";
import { readLevel } from "@/lib/game/levels";

describe("Level selection", () => {
  it.each([
    ["1", "Surface", "Easy", 10, 1],
    ["2", "Core", "Medium", 20, 0.85],
    ["3", "Abyss", "Hard", 30, 0.7],
  ])(
    "maps cookie %s to the configured stratum",
    (value, name, difficulty, basePoints, timeMultiplier) => {
      expect(readLevel(value)).toMatchObject({ name, difficulty, basePoints, timeMultiplier });
    },
  );
  it.each([undefined, null, "", "0", "4", "-1", "1.0", " 2", "03", "1e0", "1tail", 2])(
    "ignores an invalid selection (%j)",
    (value) => {
      expect(readLevel(value)).toBeUndefined();
    },
  );
});
