import { afterEach, expect, it, vi } from "vitest";
import { coach } from "@/lib/studio/coach";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("uses Gemini and returns only visible text", async () => {
  const request = vi
    .fn()
    .mockResolvedValue(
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
