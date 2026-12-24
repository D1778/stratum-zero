import { describe, expect, it } from "vitest";
import { filters, historyPage, settings, weekStart } from "../../src/lib/validation/player";

describe("Player settings", () => {
  it("normalizes names and allows muting", () => {
    expect(settings.parse({ displayName: "  A Player  ", soundEnabled: false })).toEqual({
      displayName: "A Player",
      soundEnabled: false,
    });
  });
  it.each([
    {},
    { selectedLevel: 4 },
    { displayName: " " },
    { displayName: "x".repeat(51) },
    { totalPoints: 15 },
    { userId: "other" },
    { soundEnabled: "true" },
  ])("rejects %j", (input) => expect(settings.safeParse(input).success).toBe(false));
  it.each(["0", "-1", "1.5", "99999999"])("blocks invalid history offset %s", (value) =>
    expect(historyPage.safeParse(value).success).toBe(false),
  );
});
describe("Rankings", () => {
  it("defaults to Surface all time", () =>
    expect(filters.parse({})).toEqual({ level: 1, range: "all" }));
  it.each([{ level: "0" }, { range: "month" }, { level: "1.5" }, { page: 1 }])(
    "rejects %j",
    (value) => expect(filters.safeParse(value).success).toBe(false),
  );
  it.each([
    ["2027-01-03T23:59:59Z", "2026-12-28"],
    ["2027-01-04T00:00:00Z", "2027-01-04"],
    ["2026-12-22T01:43:15+05:30", "2026-12-21"],
  ])("uses Monday UTC at %s", (date, start) =>
    expect(weekStart(new Date(date)).toISOString()).toBe(start + "T00:00:00.000Z"),
  );
});
