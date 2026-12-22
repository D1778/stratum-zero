import { it, expect, describe } from "vitest";
import { readFileSync } from "node:fs";
import { packSchema, questionSchema, type Question, type Category } from "@/lib/game/question";
import { checkAnswer, playerQuestion, shuffleOptions } from "@/lib/game/check-answer";
import { selectNextQuestion, weights } from "@/lib/game/selection";
const packs = [1, 2, 3].map((i) =>
  packSchema.parse(JSON.parse(readFileSync("content/questions/level-" + i + ".json", "utf8"))),
);
const all = packSchema.parse(packs.flat()),
  one = packs[0],
  mcq = one[0],
  news = one[27],
  out = one[30],
  debug = one[42],
  story = one[54];
describe("Content", () => {
  it.each([1, 2, 3])("level %i has the intended mix", (level) => {
    const a = packs[level - 1];
    expect(a).toHaveLength(60);
    expect(a.filter((q) => q.status === "published")).toHaveLength(57);
    expect(a.filter((q) => q.category === "current_affairs")).toHaveLength(3);
    for (const q of a) {
      expect(q.level).toBe(level);
      expect(q.hint).toBeTruthy();
      if (q.category === "current_affairs") {
        expect(q.status).toBe("draft");
        expect(q.explanation.endsWith("(Owner: verify before publishing)")).toBe(true);
        expect(q.asOf).toBe("2026-12-21");
        expect(q.expiresAt).toBe("2027-06-19");
      } else expect(q.status).toBe("published");
    }
  });
  it.each([
    [mcq, { id: "invalid slug" }],
    [mcq, { level: 4 }],
    [mcq, { answer: { line: 1 } }],
    [mcq, { options: ["a", "a", "b", "c"] }],
    [mcq, { options: ["a"] }],
    [mcq, { options: null }],
    [mcq, { code: debug.code }],
    [mcq, { asOf: "2026-12-21" }],
    [mcq, { category: "output" }],
    [out, { code: undefined }],
    [story, { scenario: "too short" }],
    [story, { scenario: "test ".repeat(151) }],
    [debug, { options: mcq.options }],
    [debug, { answer: { line: 3 } }],
    [debug, { code: { language: "python", source: "x\n".repeat(16) } }],
    [news, { asOf: undefined }],
    [news, { expiresAt: news.asOf }],
    [news, { asOf: "2025-02-29" }],
  ] as const)("rejects invalid fields %#", (q, changes) => {
    expect(questionSchema.safeParse({ ...q, ...changes }).success).toBe(false);
  });
  it("rejects duplicate IDs", () =>
    expect(packSchema.safeParse([mcq, mcq]).success).toBe(false));
  it("calculates UTC expiry across leap day", () =>
    expect(
      questionSchema.parse({ ...news, asOf: "2024-01-01", expiresAt: undefined }).expiresAt,
    ).toBe("2024-06-29"));
});
describe("Checking saved option orders", () => {
  it.each([0, 0.2, 0.5, 0.999])("permutation with random value %f", (n) => {
    const order = shuffleOptions(() => n);
    expect([...order].sort()).toEqual([0, 1, 2, 3]);
    expect(order[3]).toBe(Math.floor(n * 4));
  });
  it.each([mcq, story, out, debug])("$type accepts only its matching submission", (q) => {
    const order = [3, 0, 1, 2];
    if ("line" in q.answer) {
      expect(checkAnswer(q, q.answer, null)).toBe(true);
      expect(checkAnswer(q, { line: q.answer.line + 1 }, null)).toBe(false);
      expect(checkAnswer(q, { optionIndex: 0 }, null)).toBe(false);
    } else {
      const i = order.indexOf(q.answer.optionIndex);
      expect(checkAnswer(q, { optionIndex: i }, order)).toBe(true);
      expect(checkAnswer(q, q.answer, order)).toBe(false);
      expect(checkAnswer(q, { line: 1 }, order)).toBe(false);
      expect(checkAnswer(q, { optionIndex: i }, null)).toBe(false);
      expect(checkAnswer(q, { optionIndex: i }, [1, 1, 2, 3])).toBe(false);
    }
  });
  it("keeps solutions and hints out of all player payloads", () => {
    for (const q of all) {
      const p = playerQuestion(q, [1, 2, 3, 0]);
      for (const key of ["answer", "hint", "explanation", "tags"])
        expect(p).not.toHaveProperty(key);
      if (q.options) expect(p.options?.[0]).toBe(q.options[1]);
    }
  });
});
function pick(pool: Question[], random = 0, recent: Category[] = [], history: Question[] = []) {
  return selectNextQuestion(
    new Map(history.map((q, i) => [q.id, i])),
    { pool, level: 1, today: "2026-12-21", recent },
    () => random,
  );
}
describe("Question selection", () => {
  const live = { ...news, status: "published" } as const;
  const groups = [mcq, one[16], out, debug, story, live];
  it.each(Object.entries(weights))(
    "uses %s weight of %i independently of category size",
    (cat, weight) => {
      const pool = [mcq, one[1], ...groups.slice(1)];
      const draws = Array.from(
        { length: 100 },
        (_, i) => pick(pool, (i + 0.5) / 100)?.category,
      );
      expect(draws.filter((c) => c === cat)).toHaveLength(weight);
    },
  );
  it.each([0.01, 0.49, 0.51, 0.99])("renormalizes eligible weights at %f", (r) => {
    expect(pick([out, debug], r)?.id).toBe(r < 0.5 ? out.id : debug.id);
  });
  it.each(groups)("blocks third $category and excludes seen questions", (q) => {
    expect(pick([q], 0, [q.category, q.category])).toBeNull();
    expect(pick([q], 0, [q.category])).toBe(q);
    expect(pick(groups, 0, [], [q])).not.toBe(q);
  });
  it("recycles oldest last-seen item", () =>
    expect(pick([out, mcq], 0, [], [out, mcq, out])).toBe(mcq));
  it("skips unavailable questions", () =>
    expect(
      pick([
        packs[1][0],
        news,
        { ...mcq, status: "retired" },
        { ...live, expiresAt: "2026-12-21" },
        { ...live, asOf: "2027-01-01" },
      ]),
    ).toBeNull());
});
