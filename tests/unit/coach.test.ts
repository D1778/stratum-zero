import { afterEach, expect, it, vi } from "vitest";
import { coach } from "@/lib/studio/coach";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("uses Gemini and returns only visible text", async () => {
  const request = vi.fn().mockResolvedValue(
    Response.json({
      candidates: [
        { content: { parts: [{ thought: true, text: "hidden" }, { text: "Use a stack." }] } },
      ],
    }),
  );
  vi.stubGlobal("fetch", request);
  expect(await coach("Explain LIFO", "test")).toEqual({ answer: "Use a stack." });
  expect(request.mock.calls[0][0]).toContain("gemini-3.1-flash-lite:generateContent");
});
it("stops at quota without a paid fallback", async () => {
  const request = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", request);
  expect(await coach("Example", "test")).toMatchObject({ status: 429 });
  expect(request).toHaveBeenCalledTimes(1);
});
it("sends the last three exchanges in order before the follow-up", async () => {
  const request = vi
    .fn()
    .mockResolvedValue(
      Response.json({ candidates: [{ content: { parts: [{ text: "Done" }] } }] }),
    );
  vi.stubGlobal("fetch", request);
  await coach(
    "Why?",
    "test",
    [0, 1, 2, 3].map((i) => ({ question: "Q" + i, answer: "A" + i })),
  );
  const { contents } = JSON.parse(request.mock.calls[0][1].body);
  expect(
    contents.map((m: { role: string; parts: { text: string }[] }) => [m.role, m.parts[0].text]),
  ).toEqual([
    ["user", "Q1"],
    ["model", "A1"],
    ["user", "Q2"],
    ["model", "A2"],
    ["user", "Q3"],
    ["model", "A3"],
    ["user", "Why?"],
  ]);
});
