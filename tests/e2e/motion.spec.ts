import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

const sprintId = "32e4eff6-2c29-4914-a238-14c07ce4af3b";
const stats = {
  sprintId,
  level: 1,
  score: 0,
  livesLeft: 3,
  streak: 0,
  correctCount: 0,
  status: "active",
};
const fixture = process.env.SZ_MOTION_FIXTURE === "1";
const sizes = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

async function capture(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  const path = "tests/e2e/__screenshots__/portal-" + width + "x" + height + "-" + name + ".jpg";
  await page.screenshot({ path, quality: 90 });
}

test("portal frames, keyboard, pointer, reduced motion and timer", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(300000);
  page.setDefaultTimeout(25000);
  const email = "sz-e2e-" + randomUUID() + "@example.com";
  const path = fixture ? "/" : "/play";
  const errors: string[] = [];
  const samples: string[] = [];
  let starts = 0;
  let position = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.text().includes("[portal]")) samples.push(message.text());
  });
  // Keep all runs deterministic and leave the real question bank untouched.
  await page.route("**/api/sprints**", async (route) => {
    const url = route.request().url();
    if (url.endsWith("/api/sprints")) {
      starts++;
      position = 0;
      return route.fulfill({ json: stats });
    }
    if (url.endsWith("/answer")) {
      return route.fulfill({
        json: {
          ...stats,
          correct: true,
          correctAnswer: { optionIndex: 0 },
          points: 10,
          explanation: "A stack is last in, first out.",
          sprintEnded: false,
        },
      });
    }
    if (!url.endsWith("/next")) return route.abort();
    position++;
    const now = Date.now();
    await route.fulfill({
      json: {
        ...stats,
        position,
        itemId: String(position),
        serverNow: now,
        servedAt: now,
        timeLimitMs: 30000,
        hasClue: false,
        hintUsed: false,
        question: {
          id: "test",
          type: "mcq",
          category: "concepts",
          prompt: "Which structure removes the newest item first?",
          options: ["Stack", "Queue", "Set", "Tree"],
        },
      },
    });
  });

  const start = page.getByRole("button", { name: "Begin Descent" });
  const timer = page.getByRole("timer");
  const skip = page.getByRole("button", { name: "Skip card reveal" });
  const ready = async () => {
    await page.goto(path);
    await start.waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector("img")?.decode();
      const art = new Image();
      art.src = "/strata.webp";
      await art.decode();
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(page.viewportSize()!.width);
  };
  try {
    if (!fixture) {
      const signup = await page.request.post("/api/auth/sign-up/email", {
        headers: { Origin: baseURL! },
        data: { email, name: "Demo Player", password: randomUUID() },
      });
      expect(signup.ok()).toBe(true);
    }
    // Real time first. Exclude the simulated frames from performance data.
    for (const size of sizes) {
      await page.setViewportSize(size);
      await ready();
      await page.getByRole("button", { name: /Core/ }).click();
      await expect(page.getByText("Level 2 · Medium")).toBeVisible();
      await page.getByRole("button", { name: /Surface/ }).click();
      const n = starts;
      await start.evaluate((element: HTMLElement) => {
        element.click();
        element.click();
      });
      await expect(skip).toBeVisible();
      expect(starts).toBe(n + 1);
      await expect(timer).toHaveCount(0);
      await page.keyboard.press("1");
      await page.keyboard.press("Space");
      await expect(timer).toBeVisible();
      await expect(page.getByRole("button", { name: "Submit answer" })).toBeDisabled();
      console.log("Real time", size.width, samples.at(-1) ?? "production logging disabled");
      await page.locator(".answer-key").first().click();
      await page.getByRole("button", { name: "Submit answer" }).click();
      await page.getByRole("button", { name: "Next question" }).click();
      await expect(skip).toBeVisible();
      await expect(timer).toHaveCount(0);
      await skip.click();
      await expect(timer).toBeVisible();
    }

    for (const size of sizes) {
      await page.setViewportSize(size);
      await ready();
      await page.emulateMedia({ reducedMotion: "reduce" });
      await start.click();
      await expect(page.locator(".no-sparks")).toBeAttached();
      await expect(timer).toBeVisible();
      await expect(skip).toHaveCount(0);
      await expect(page.locator(".portal-canvas")).toHaveCount(0);
      await capture(page, "reduced");
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }

    // Freeze JavaScript time and seek CSS/Web Animations separately.
    await page.clock.install();
    for (const size of sizes) {
      await page.setViewportSize(size);
      await ready();
      // Let Next stream the launch page and hydrate its controls before freezing time.
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(new Date(now + 1500));
      await page.clock.runFor(1300);
      await start.evaluate((element: HTMLElement) => element.click());
      await page.locator(".descent:disabled").waitFor({ state: "attached" });
      await page.clock.runFor(120);
      const canvas = page.locator(".portal-canvas");
      await canvas.waitFor({ state: "attached" });
      let last = 0;
      for (const ms of [0, 300, 700, 1100, 1500]) {
        if (ms > last) await page.clock.runFor(ms - last);
        last = ms;
        await page.evaluate((time) => {
          for (const animation of document.getAnimations()) {
            animation.pause();
            const target = (animation.effect as KeyframeEffect).target;
            animation.currentTime = target?.closest(".deal")
              ? Math.max(0, time - 1380)
              : target?.matches(".collapse-point")
                ? time
                : time + 1420;
          }
        }, ms);
        if (ms === 700) {
          const clip = await page.locator(".arena-stage").evaluate((e) => e.style.clipPath);
          expect(clip).toContain("circle(");
          expect(parseFloat(clip.slice(7))).toBeGreaterThan(100);
          await expect(page.locator(".arena")).toBeAttached();
        }
        await capture(page, String(ms).padStart(4, "0"));
      }
      await page.clock.runFor(250);
      await canvas.waitFor({ state: "detached" });
      await skip.waitFor({ state: "attached" });
      await expect(timer).toHaveCount(0);
      await page.evaluate(() =>
        document.getAnimations().forEach((a) => {
          a.pause();
          a.currentTime = 1500;
        }),
      );
      await capture(page, "face");
      await page.clock.runFor(2050);
      await expect(timer).toHaveText("30");
      await expect(skip).toHaveCount(0);
      await page.clock.resume();
    }
    expect(errors).toEqual([]);
  } finally {
    if (!fixture) {
      execFileSync(
        process.execPath,
        ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
        { timeout: 45000 },
      );
    }
  }
});
