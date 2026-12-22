import { withAuthCooldown } from "./auth-cooldown";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import seed from "../../content/questions/level-1.json";
import { packSchema } from "../../src/lib/game/question";
import type { Round, Feedback } from "../../src/lib/game/sprint";

const questions = packSchema.parse(seed);
async function capture(page: Page, name: string) {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector("img")?.decode();
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: "tests/e2e/__screenshots__/arena-" + name + "-" + width + "x" + height + ".jpg",
      fullPage: name !== "pause",
      quality: 90,
      animations: "disabled",
    });
  }
}

test("A complete sprint protects the answer key and resumes after refresh", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(600000);
  page.setDefaultTimeout(25000);
  const email = "sz-e2e-" + randomUUID() + "@example.com";
  const headers = { Origin: baseURL! };
  const request = page.request;
  try {
    const signUp = await withAuthCooldown(() =>
      request.post("/api/auth/sign-up/email", {
        headers,
        data: { email, name: "Demo Player", password: randomUUID() },
      }),
    );
    expect(signUp.ok(), "Signup status " + signUp.status()).toBe(true);
    const redeem = !process.env.PLAYWRIGHT_PRODUCTION;
    await page.goto(redeem ? "/play?sz_test=1" : "/play");
    await page.getByRole("button", { name: /Surface/ }).click();
    await capture(page, "launch");
    let enter = page.getByRole("button", { name: "Begin Descent" });
    const seen = new Set<string>();
    const captures = new Set<string>();
    for (let position = 1; position <= 10; position++) {
      const pending = page.waitForResponse(
        (r) => r.url().endsWith("/next") && r.request().method() === "POST",
        { timeout: 50000 },
      );
      await enter.click();
      const response = await pending;
      expect(response.ok()).toBeTruthy();
      const item: Round = await response.json();
      expect(JSON.stringify(item)).not.toMatch(
        /"(answer|explanation|hint|optionOrder|questionSnapshot)"\s*:/,
      );
      expect(item.position).toBe(position);
      expect(seen.has(item.question.id)).toBe(false);
      seen.add(item.question.id);
      const original = questions.find((q) => q.id === item.question.id)!;
      expect(original).toBeDefined();
      if (position === 1) {
        const repeat = await request.post(response.url(), { headers, data: {} });
        expect(await repeat.json()).toMatchObject({
          itemId: item.itemId,
          servedAt: item.servedAt,
        });
        await page.reload();
        await expect(page.locator(".arena h1")).toHaveText(original.prompt);
        await expect(page.getByRole("timer")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog", { name: "Sprint menu" })).toBeVisible();
        await capture(page, "pause");
        await page.getByRole("button", { name: "Resume" }).click();
        await page.keyboard.press("h");
        await expect(page.locator(".hint-text")).toBeVisible();
      }
      await expect(page.locator(".arena h1")).toHaveText(original.prompt);
      await expect(page.getByRole("timer")).toBeVisible();
      if (!captures.has(original.type)) {
        await capture(page, original.type);
        captures.add(original.type);
      }
      const key = original.answer;
      const index =
        "line" in key
          ? key.line - 1
          : item.question.options!.indexOf(original.options![key.optionIndex]);
      expect(index).toBeGreaterThanOrEqual(0);
      const intentionallyWrong = redeem && position === 3;
      const choices = page.locator(".answer-key");
      let choice = intentionallyWrong ? 0 : index;
      while (
        intentionallyWrong &&
        (choice === index || (await choices.nth(choice).isDisabled()))
      )
        choice++;
      await choices.nth(choice).click();
      const answered = page.waitForResponse((r) => r.url().endsWith("/answer"), {
        timeout: 45000,
      });
      await page.getByRole("button", { name: "Submit answer" }).click();
      const result: Feedback = await (await answered).json();
      expect(result.correct).toBe(!intentionallyWrong);
      expect(result.livesLeft).toBe(3);
      if (intentionallyWrong) {
        expect(result.points).toBe(0);
        await page.getByRole("button", { name: "Redeem your life" }).click();
        await page.getByRole("button", { name: "Start", exact: true }).click();
        await page.waitForFunction(() => !!window.__sz);
        await page.evaluate(() => window.__sz!.forceWin());
        await expect(page.locator(".verdict")).toContainText("Life kept");
      } else expect(result.points).toBeGreaterThan(0);
      if (position === 1) {
        const replay = await request.post(response.url().replace(/next$/, "answer"), {
          headers,
          data: { itemId: item.itemId, submission: key },
        });
        expect(replay.status()).toBe(409);
        await page.reload();
        await expect(page.locator(".verdict")).toContainText(original.explanation);
      }
      enter = page.getByRole("button", {
        name: position === 10 ? "View summary" : "Next question",
      });
    }
    await enter.click();
    await expect(page.getByRole("heading", { name: "Sprint complete" })).toBeVisible({
      timeout: 45000,
    });
    await expect(page.locator(".medallion")).toContainText("gold");
    await expect(page.locator(".report")).toContainText(redeem ? "90%" : "100%");
    await capture(page, "summary");
    await page.getByRole("link", { name: "Profile", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Badge cabinet" })).toBeVisible();
    await expect(page.locator(".earned")).toContainText(["First Descent"]);
    await expect(page.locator(".tier-list .tier-gold strong")).toHaveText("1");
    await capture(page, "profile");
    const me = await (await request.get("/api/me")).json();
    expect(me.stats).toMatchObject({ completed: 1, gold: 1, correct: redeem ? 9 : 10 });
    const board = await (await request.get("/api/leaderboard?level=1&range=all")).json();
    expect(board.me).toMatchObject({
      points: me.profile.totalPoints,
      mine: true,
      completed: 1,
    });
    expect(JSON.stringify(board.entries)).not.toMatch(/"(userId|email|player)"/);
    await page.getByRole("link", { name: "Leaderboard" }).click();
    await expect(page.locator(".my-row")).toContainText("Demo Player");
    await page.getByRole("link", { name: "This week" }).click();
    await expect(page.getByRole("link", { name: "This week" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(page.locator(".my-row")).toBeVisible();
    await capture(page, "leaderboard");
    await page.getByRole("link", { name: /Core/ }).click();
    await expect(page.locator(".my-row")).toHaveCount(0);
    await page.getByRole("link", { name: "Profile", exact: true }).click();
    await page.getByRole("link", { name: /Surface.*gold/i }).click();
    await expect(page.getByRole("heading", { name: "Sprint complete" })).toBeVisible();
  } finally {
    execFileSync(
      process.execPath,
      ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
      { timeout: 45000 },
    );
  }
});
