import { expect, it } from "vitest";
import { packSchema, type Category } from "@/lib/game/question";
import { selectNextQuestion } from "@/lib/game/selection";
import { playerQuestion, checkAnswer, shuffleOptions } from "@/lib/game/check-answer";
import { outcome, timing, timeLimit } from "@/lib/game/rules";
import { scoreAnswer } from "@/lib/game/scoring";
import { tier } from "@/lib/game/badges";
import first from "../../content/questions/level-1.json";
import second from "../../content/questions/level-2.json";
import third from "../../content/questions/level-3.json";

const packs = [first, second, third].map((pack) => packSchema.parse(pack));
it.each([1, 2, 3] as const)(
  "plays ten questions on level %i with two mistakes and a hint",
  (level) => {
    const seen = new Map<string, number>();
    const recent: Category[] = [];
    let lives = 3,
      streak = 0,
      correct = 0,
      score = 0;
    const draws = [0.1, 0.4, 0.52, 0.65, 0.97, 0.37, 0.71, 0.23, 0.84, 0.55];
    for (let i = 0; i < 10; i++) {
      const q = selectNextQuestion(
        seen,
        { pool: packs[level - 1], level, recent, today: "2026-12-22" },
        () => draws[i],
      )!;
      expect(q).toBeDefined();
      expect(seen.has(q.id)).toBe(false);
      seen.set(q.id, i);
      recent.push(q.category);
      const order = q.options ? shuffleOptions(() => draws[i]) : null;
      const shown = JSON.parse(JSON.stringify(playerQuestion(q, order)));
      for (const field of ["answer", "hint", "explanation", "optionOrder"])
        expect(shown).not.toHaveProperty(field);
      const answer = q.answer;
      const choice =
        "line" in answer
          ? { line: answer.line }
          : { optionIndex: shown.options.indexOf(q.options![answer.optionIndex]) };
      const limit = timeLimit(level, q.type);
      const elapsed = i === 7 ? limit + 4501 : 3500;
      const clock = timing(0, elapsed, limit);
      const submitted =
        i === 3
          ? "line" in choice
            ? { line: choice.line === 1 ? 2 : 1 }
            : { optionIndex: (choice.optionIndex + 1) % 4 }
          : choice;
      const right = !clock.timedOut && checkAnswer(q, submitted, order);
      expect(right).toBe(i !== 3 && i !== 7);
      const awarded = scoreAnswer(level, right, streak, clock.remainingMs, limit, i === 2);
      streak = awarded.streak;
      score += awarded.points;
      correct += Number(right);
      const result = outcome(i + 1, lives, right, false);
      lives = result.lives;
      expect(result.status).toBe(i === 9 ? "completed" : "active");
    }
    expect(score).toBeGreaterThan(0);
    expect(lives).toBe(1);
    expect(streak).toBe(2);
    expect(correct).toBe(8);
    expect(tier(true, correct)).toBe("silver");
  },
);
