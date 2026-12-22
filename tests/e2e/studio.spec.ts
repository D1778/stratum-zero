import { test, expect, type APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { withAuthCooldown } from "./auth-cooldown";
test("Studio, coding, study, SQL and two-player sync", async ({ page, browser, baseURL }) => {
  test.setTimeout(240000);
  const second = await browser.newContext({ baseURL });
  const emails: string[] = [];
  const headers = { Origin: baseURL! };
  async function signup(client: APIRequestContext) {
    const email = "sz-e2e-" + randomUUID() + "@example.com";
    emails.push(email);
    const password = randomUUID();
    const res = await withAuthCooldown(() =>
      client.post("/api/auth/sign-up/email", {
        headers,
        data: { email, name: "Demo Player", password },
      }),
    );
    expect(res.ok()).toBeTruthy();
  }
  async function post(data: object, client = page.request) {
    const res = await client.post("/api/studio", { headers, data });
    expect(res.status()).toBe(200);
    return res.json();
  }
  async function screens(name: string) {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [320, 690],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name + " at " + width,
      ).toBeLessThanOrEqual(width);
      if (width !== 320)
        await page.screenshot({
          path:
            "tests/e2e/__screenshots__/studio-" + name + "-" + width + "x" + height + ".jpg",
          animations: "disabled",
          quality: 72,
        });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  try {
    await page.goto("/studio");
    await expect(page).toHaveURL(/sign-in/);
    await signup(page.request);
    await signup(second.request);
    await page.goto("/play");
    await page.getByRole("link", { name: /Explore Studio/ }).click();
    await expect(page.getByRole("heading", { name: "Command deck" })).toBeVisible();
    await screens("home");
    await page.goto("/studio/code");
    await expect(page.getByText("Signal sum", { exact: true })).toBeVisible();
    await screens("catalog");
    await page.getByText("Signal sum", { exact: true }).click();
    const editor = page.locator(".cm-content");
    await expect(editor).toBeVisible();
    await screens("code");
    const source = "function solve(a) { return a.reduce((x, y) => x + y, 0) }";
    await editor.click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(source);
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(page.getByText(/Accepted · 15\/15/).first()).toBeVisible();
    const job = { action: "submit", slug: "p1", language: "javascript", source };
    expect((await post(job)).points).toBe(0);
    const other = await post(job, second.request);
    expect(other.points).toBe(25);
    expect(other.cases).toHaveLength(2);
    const drill = await post({ action: "drill", id: 0 });
    expect(drill.answer).toBeUndefined();
    const choice = drill.choices.indexOf(7);
    expect((await post({ action: "drill", id: 0, choice })).points).toBe(5);
    expect((await post({ action: "drill", id: 0, choice })).points).toBe(0);
    await page.goto("/studio/learn");
    await expect(page.getByText("Mixed mock test")).toBeVisible();
    await screens("learn");
    await page.getByRole("button", { name: "Start mock test" }).click();
    await expect(page.locator(".answers button")).toHaveCount(4);
    await page.goto("/studio/battle");
    await screens("battle");
    const { code } = await post({ action: "private" });
    expect(
      (
        await second.request.post("/api/studio", { headers, data: { action: "check", code } })
      ).status(),
    ).toBe(404);
    const guest = await post({ action: "join", code }, second.request);
    expect(guest.card).toEqual((await post({ action: "check", code })).card);
    for (let index = 0; index < 5; index++) {
      const data = { action: "answer", index, choice: 0, code };
      await post(data);
      if (!index) expect((await post(data)).done).toBe(1);
      await post(data, second.request);
    }
    expect((await post({ action: "check", code })).outcome).toBe("Draw");
    await page.goto("/studio/labs");
    await expect(editor).toBeVisible();
    await page.getByRole("button", { name: "Run SQL" }).click();
    await expect(page.getByText("Zoe", { exact: true })).toBeVisible();
    await screens("labs");
    for (const name of [
      "arcade",
      "campaign",
      "interview",
      "mentor",
      "contests",
      "achievements",
      "community",
    ]) {
      await page.goto("/studio/" + name);
      await expect(page.locator(".sz-main h1")).toBeVisible();
      await screens(name);
    }
    await post({ action: "post", topic: "General", body: "Ready to practise" });
    await page.reload();
    await expect(page.getByText("Ready to practise")).toBeVisible();
  } finally {
    await second.close();
    for (const email of emails)
      execFileSync(
        process.execPath,
        ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
        { timeout: 45000 },
      );
  }
});
