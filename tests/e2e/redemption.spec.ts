import { withAuthCooldown } from "./auth-cooldown";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import pack from "../../content/questions/level-1.json";
import { packSchema } from "../../src/lib/game/question";
import type { Round, Feedback, Stats } from "../../src/lib/game/sprint";
import { gameKeys, snippet, targets, type GameKey } from "../../src/lib/game/minigame-rules";
import { bugStream } from "../../src/lib/game/bug-lines";

const questions = packSchema.parse(pack);
const users = new Map<string, string>();
function cleanup(info: TestInfo) {
  const email = users.get(info.testId);
  if (!email) return;
  execFileSync(
    process.execPath,
    ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
    { timeout: 45000 },
  );
  users.delete(info.testId);
}
test.beforeEach(async ({ page, baseURL }, info) => {
  test.setTimeout(120000);
  page.setDefaultTimeout(18000);
  const email = "sz-e2e-" + randomUUID() + "@example.com";
  users.set(info.testId, email);
  const signup = await withAuthCooldown(() =>
    page.request.post("/api/auth/sign-up/email", {
      headers: { Origin: baseURL! },
      data: { email, name: "Demo Player", password: randomUUID() },
    }),
  );
  expect(signup.ok(), "Signup status " + signup.status()).toBe(true);
});
test.afterEach(async ({}, info) => cleanup(info));

async function capture(page: Page, label: string) {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({
      path: "tests/e2e/__screenshots__/mini-" + label + "-" + width + "x" + height + ".jpg",
      quality: 84,
    });
  }
}

test("wrong answer, win, refresh, three losses and collapsed summary", async ({
  page,
  baseURL,
}) => {
  test.skip(!!process.env.PLAYWRIGHT_PRODUCTION, "The force hook only runs in development.");
  const headers = { Origin: baseURL! };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play?sz_test=1");
  for (let turn = 0; turn < 4; turn++) {
    const ready = page.waitForResponse((r) => r.url().endsWith("/next"));
    await page
      .getByRole("button", { name: turn === 0 ? "Begin Descent" : "Next question" })
      .click();
    const item: Round = await (await ready).json();
    await expect(page.getByRole("timer")).toBeVisible();
    const original = questions.find((q) => q.id === item.question.id)!;
    const answer = original.answer;
    const right =
      "line" in answer
        ? answer.line - 1
        : item.question.options!.indexOf(original.options![answer.optionIndex]);
    const answers = page.locator(".answer-key");
    let wrong = 0;
    while (wrong === right || (await answers.nth(wrong).isDisabled())) wrong++;
    await answers.nth(wrong).click();
    const submitted = page.waitForResponse((r) => r.url().endsWith("/answer"));
    await page.getByRole("button", { name: "Submit answer" }).click();
    const reply: Feedback = await (await submitted).json();
    expect(reply.correct).toBe(false);
    expect(reply.minigame?.won).toBeNull();
    expect(reply.livesLeft).toBe(turn === 0 ? 3 : 4 - turn);
    const id = reply.minigame!.runId;
    if (turn === 0) {
      const blocked = await page.request.post("/api/sprints/" + reply.sprintId + "/next", {
        headers,
        data: {},
      });
      expect(blocked.status()).toBe(409);
      const early = await page.request.post("/api/minigames/" + id + "/result", {
        headers,
        data: { durationMs: 1, score: 0, won: false },
      });
      expect(early.status()).toBe(400);
    }
    await page.getByRole("button", { name: "Redeem your life" }).click();
    await expect(page.locator(".reel")).toBeVisible();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.locator(".redemption")).toHaveAttribute("data-stage", "play");
    if (turn === 0) {
      await page.locator(".mini-meter").waitFor();
      await page.reload();
      await expect(page.locator(".redemption")).toHaveAttribute(
        "data-game",
        reply.minigame!.gameKey,
      );
    }
    await page.waitForFunction(() => !!window.__sz);
    const settled = page.waitForResponse((r) => r.url().endsWith("/" + id + "/result"));
    await page.evaluate(
      (win) => (win ? window.__sz!.forceWin() : window.__sz!.forceLose()),
      turn === 0,
    );
    const saved = await settled;
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({
      livesLeft: 3 - turn,
      score: 5,
      streak: 0,
      redemptionPoints: turn === 0 ? 5 : 0,
      sprintEnded: turn === 3,
    });
    await expect(page.locator(".verdict")).toContainText(
      turn === 0 ? "Life kept" : "Life lost",
    );
    const again = await page.request.post("/api/minigames/" + id + "/result", {
      headers,
      data: { durationMs: 4000, score: 0, won: false },
    });
    expect(again.status()).toBe(409);
  }
  await page.getByRole("button", { name: "View summary" }).click();
  await expect(page.getByRole("heading", { name: "Out of lives" })).toBeVisible();
  await capture(page, "collapsed");
});

test("skip redemption immediately, charge once and advance or end", async ({
  page,
  baseURL,
}) => {
  const headers = { Origin: baseURL! };
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play");
  for (let lives = 3; lives > 0; lives--) {
    const ready = page.waitForResponse((r) => r.url().endsWith("/next"));
    if (lives === 3) await page.getByRole("button", { name: "Begin Descent" }).click();
    else await page.getByRole("button", { name: "Lose 1 life and continue" }).click();
    const item: Round = await (await ready).json();
    const original = questions.find((q) => q.id === item.question.id)!;
    const answer = original.answer;
    const right =
      "line" in answer
        ? answer.line - 1
        : item.question.options!.indexOf(original.options![answer.optionIndex]);
    const answers = page.locator(".answer-key");
    let wrong = 0;
    while (wrong === right || (await answers.nth(wrong).isDisabled())) wrong++;
    await answers.nth(wrong).click();
    const submitted = page.waitForResponse((r) => r.url().endsWith("/answer"));
    await page.getByRole("button", { name: "Submit answer" }).click();
    const reply: Feedback = await (await submitted).json();
    expect(reply.livesLeft).toBe(lives);
    await expect(page.getByRole("button", { name: "Redeem your life" })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator(".redemption")).toHaveCount(0);
    if (lives === 1) {
      await page.getByRole("button", { name: "Lose last life and end sprint" }).click();
      await expect(page.getByRole("heading", { name: "Out of lives" })).toBeVisible();
      const replay = await page.request.post(
        "/api/minigames/" + reply.minigame!.runId + "/result",
        { headers, data: { skip: true } },
      );
      expect(replay.status()).toBe(409);
    }
  }
});

test("changing level abandons a pending run once", async ({ page, baseURL }) => {
  const headers = { Origin: baseURL! };
  const post = (path: string, data: object) =>
    page.request.post("/api/sprints" + path, { headers, data });
  const first: Stats = await (await post("", { level: 1 })).json();
  const path = "/" + first.sprintId;
  const item: Round = await (await post(path + "/next", {})).json();
  const original = questions.find((q) => q.id === item.question.id)!;
  const answer = original.answer;
  const submission =
    "line" in answer
      ? { line: item.lines!.findIndex((l, i) => l.length > 0 && i + 1 !== answer.line) + 1 }
      : {
          optionIndex:
            (item.question.options!.indexOf(original.options![answer.optionIndex]) + 1) % 4,
        };
  const reply: Feedback = await (
    await post(path + "/answer", { itemId: item.itemId, submission })
  ).json();
  expect(reply.minigame?.won).toBeNull();
  expect((await post("", { level: 2 })).status()).toBe(409);
  const restart = { sprintId: first.sprintId, attempted: 1 };
  expect((await post("", { level: 1, restart: { ...restart, attempted: 0 } })).status()).toBe(
    409,
  );
  expect((await post("", { level: 2, restart })).ok()).toBe(true);
  expect((await post("", { level: 2, restart })).status()).toBe(409);
  const old = await (await page.request.get("/api/sprints" + path)).json();
  expect(old).toMatchObject({
    status: "abandoned",
    score: -1,
    livesLeft: 2,
    feedback: { minigame: { won: false } },
  });
});

async function fixture(page: Page, key: GameKey) {
  const sprintId = randomUUID();
  const reply = {
    sprintId,
    level: 1,
    score: 0,
    livesLeft: 3,
    streak: 0,
    correctCount: 0,
    status: "active",
  };
  await page.route("**/api/sprints/" + sprintId, (route) => {
    const now = Date.now();
    return route.fulfill({
      json: {
        ...reply,
        current: {
          itemId: "mock",
          position: 1,
          serverNow: now,
          servedAt: now,
          timeLimitMs: 30000,
          question: {
            type: "mcq",
            category: "concepts",
            prompt: "Choose a structure.",
            options: ["Stack", "Queue", "List", "Tree"],
          },
        },
        feedback: {
          ...reply,
          correct: false,
          submission: { optionIndex: 0 },
          correctAnswer: { optionIndex: 1 },
          explanation: "Play for your life.",
          points: 0,
          minigame: {
            runId: randomUUID(),
            gameKey: key,
            seed: 42,
            difficulty: "hard",
            startedAt: now,
            serverNow: now,
            won: null,
          },
        },
      },
    });
  });
  await page.goto("/play?run=" + sprintId);
  await page.getByRole("button", { name: "Redeem your life" }).click();
  await expect(page.locator(".redemption")).toHaveAttribute("data-stage", "ready");
  if (key === "binary-blitz") await capture(page, "roulette");
  if (await page.getByRole("button", { name: "Start", exact: true }).isVisible())
    await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.locator(".mini-meter").waitFor();
  expect(await page.evaluate(() => typeof window.__sz)).toBe("undefined");
}

for (const key of gameKeys)
  test("real controls and viewport checks for " + key, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    if (key === "bug-smash") await page.clock.install();
    await fixture(page, key);
    // Keep the live stream still while taking the two screenshots.
    if (key === "bug-smash") await page.clock.pauseAt(new Date(Date.now() + 400));
    await capture(page, key);
    // Moving rings and shutters must pivot around the lens even mid-animation.
    for (const offset of await page
      .locator(".rotor :is(.aperture, .orbit, .sweep)")
      .evaluateAll((parts) =>
        parts.map((part) => {
          const matrix = (part as SVGGraphicsElement).getCTM()!;
          const center = (part.parentNode as SVGGraphicsElement).getCTM()!;
          return Math.hypot(matrix.e - center.e, matrix.f - center.f);
        }),
      )) {
      expect(offset).toBeLessThan(0.1);
    }
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 740 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    await page.route("**/api/minigames/*/result", (route) =>
      route.fulfill({ status: 503, json: { error: "Fixture complete" } }),
    );
    const sent = page.waitForRequest((r) => r.url().endsWith("/result"), { timeout: 45000 });
    if (key === "binary-blitz") {
      for (const [i, target] of targets(42, "hard").entries()) {
        await expect(page.locator(".binary-readout strong").first()).toHaveText(String(target));
        for (let bit = 0; bit < 8; bit++)
          if (target & (1 << (7 - bit))) {
            if (i === 1) await page.keyboard.press(String(bit + 1));
            else await page.locator(".bit-grid button").nth(bit).click();
          }
      }
    } else if (key === "type-sprint") {
      await page.setViewportSize({ width: 360, height: 400 });
      const field = page.getByRole("textbox", { name: "Type the snippet" });
      await page.locator(".type-field").click();
      await expect(field).toBeFocused();
      await expect(page.locator(".type-field code")).toBeInViewport();
      await field.pressSequentially("x");
      await expect(page.locator(".typo")).toHaveCount(1);
      await field.press("Backspace");
      await field.fill(snippet(42, "hard") + "  ");
    } else {
      const rows = bugStream(42);
      for (const row of rows.filter((v) => v.bug).slice(0, 9)) {
        const button = page.locator(".bug-feed button").filter({ hasText: row.text });
        for (let i = 0; i < 25; i++) {
          if ((await button.count()) && (await button.isEnabled())) break;
          await page.clock.runFor(200);
        }
        await expect(button).toBeEnabled();
        await page.keyboard.press(await button.locator("kbd").innerText());
        await page.clock.runFor(100);
      }
      await page.clock.runFor(500);
    }
    expect((await sent).postDataJSON()).toMatchObject({ won: true });
  });
