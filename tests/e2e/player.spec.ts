import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { withAuthCooldown } from "./auth-cooldown";
import { playerQuestion } from "../../src/lib/game/check-answer";
import { packSchema } from "../../src/lib/game/question";
import pack from "../../content/questions/level-1.json";

async function checkSizes(page: Page, name: string) {
  for (const [width, height] of [
    [320, 640],
    [360, 740],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    const issues = await page.evaluate(async () => {
      await document.fonts.ready;
      const targets = Array.from(
        document.querySelectorAll("main :is(a,button,select,input:not([type=checkbox]))"),
      );
      const small = targets
        .filter((node) => {
          const box = node.getBoundingClientRect();
          return box.width > 0 && (box.height < 43.9 || box.width < 43.9);
        })
        .map((node) => node.getAttribute("aria-label") || node.textContent);
      return { overflow: document.documentElement.scrollWidth > window.innerWidth, small };
    });
    expect.soft(issues, name + " at " + width).toEqual({ overflow: false, small: [] });
    if (width === 390 || width === 1440) {
      await page.screenshot({
        path: "tests/e2e/__screenshots__/release-" + name + "-" + width + "x" + height + ".jpg",
        quality: 83,
        fullPage: name !== "settings",
        animations: "disabled",
      });
    }
  }
}

test("Public recovery page and response headers", async ({ page }) => {
  const home = await page.goto("/");
  expect(home?.headers()["x-frame-options"]).toBe("DENY");
  expect(home?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
    "content",
    /opengraph-image/,
  );
  const image = await page.request.get("/opengraph-image");
  expect(image.headers()["content-type"]).toMatch(/image\/png/);
  await page.goto("/unknown-stratum");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await checkSizes(page, "404");
  await page.getByRole("link", { name: "Choose a level" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("Profile privacy, edits, level filters and empty states", async ({ page, baseURL }) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(25000);
  const email = "sz-e2e-" + randomUUID() + "@example.com";
  const headers = { Origin: baseURL! };
  const request = page.request;
  try {
    const signup = await withAuthCooldown(() =>
      request.post("/api/auth/sign-up/email", {
        headers,
        data: { name: "Demo Player", email, password: randomUUID() },
      }),
    );
    expect(signup.ok()).toBe(true);
    expect(
      (
        await request.patch("/api/me", {
          headers: { Origin: "https://example.invalid" },
          data: { displayName: "Test" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (await request.patch("/api/me", { headers, data: { totalPoints: 90 } })).status(),
    ).toBe(400);
    expect((await request.get("/api/leaderboard?level=1&range=month")).status()).toBe(400);
    const profile = await (await request.get("/api/me")).json();
    expect(profile.stats.total).toBe(0);
    expect(profile.badges).toHaveLength(6);
    expect(profile.profile.totalPoints).toBe(0);
    await page.goto("/play");
    await expect(page.getByRole("button", { name: "Begin Descent" })).toBeVisible();
    await checkSizes(page, "launch");
    await page.getByRole("link", { name: "Profile", exact: true }).click();
    await expect(page.locator(".badge-list .locked")).toHaveCount(6);
    await checkSizes(page, "profile");
    await page.getByRole("button", { name: "Edit profile" }).click();
    await checkSizes(page, "settings");
    await page.getByLabel("Display name").fill("Orbit Player");
    await page.getByLabel("Preferred level").selectOption("2");
    await page.getByLabel("Sound effects").uncheck();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: "Orbit Player" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Orbit Player" })).toBeVisible();
    await page.getByRole("link", { name: "Leaderboard" }).click();
    await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
    await checkSizes(page, "leaderboard");
    await page.getByRole("link", { name: /Abyss/ }).click();
    await expect(page).toHaveURL(/level=3/);
    await page.getByRole("link", { name: "Play", exact: true }).click();
    await expect(page.getByRole("button", { name: "Enable sound" })).toBeVisible();
    // Measure the actual Web Audio signal sent to the output on enable.
    await page.evaluate(() => {
      const original = AudioContext.prototype.createGain;
      AudioContext.prototype.createGain = function () {
        const gain = original.call(this);
        const meter = this.createAnalyser();
        gain.connect(meter);
        const samples = new Float32Array(meter.fftSize);
        let tries = 0;
        function measure() {
          meter.getFloatTimeDomainData(samples);
          if (samples.some((sample) => Math.abs(sample) > 0.01))
            document.body.dataset.tone = "heard";
          else if (++tries < 90) requestAnimationFrame(measure);
        }
        requestAnimationFrame(measure);
        return gain;
      };
    });
    await page.getByRole("button", { name: "Enable sound" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-tone", "heard", { timeout: 4000 });
    await page.getByRole("button", { name: "Mute sound" }).click();
    await expect(page.getByText("Level 2 · Medium")).toBeVisible();
    // An actual random sprint may not include all four question types.
    // Use fixed public payloads to check each layout independently of the draw.
    const questions = packSchema.parse(pack);
    for (const type of ["mcq", "debugging", "output_prediction", "case_study"]) {
      const q = questions.find((item) => item.type === type && item.status === "published")!;
      const sprintId = randomUUID();
      const lines = q.code
        ? JSON.parse(
            execFileSync(
              process.execPath,
              [
                "--conditions=react-server",
                "--import",
                "tsx",
                "-e",
                "require('./src/lib/game/highlight.ts').highlight(JSON.parse(process.argv[1])).then(lines=>console.log(JSON.stringify(lines)))",
                JSON.stringify(q.code),
              ],
              { encoding: "utf8" },
            ),
          )
        : undefined;
      await page.route("**/api/sprints/" + sprintId, (route) => {
        const now = Date.now();
        return route.fulfill({
          json: {
            sprintId,
            status: "active",
            level: 1,
            score: 0,
            streak: 0,
            livesLeft: 3,
            correctCount: 0,
            feedback: null,
            current: {
              position: 1,
              itemId: randomUUID(),
              servedAt: now,
              serverNow: now,
              timeLimitMs: 30000,
              hintUsed: false,
              hasClue: true,
              lines,
              question: playerQuestion(q, [0, 1, 2, 3]),
            },
          },
        });
      });
      await page.goto("/play?run=" + sprintId);
      await expect(page.locator(".arena h1")).toHaveText(q.prompt);
      await checkSizes(page, type);
    }
  } finally {
    execFileSync(
      process.execPath,
      ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
      { timeout: 45000 },
    );
  }
});
