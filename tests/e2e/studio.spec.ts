import { test, expect, type APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { withAuthCooldown } from "./auth-cooldown";
test("Studio, coding, study, SQL and two-player sync", async ({ page, browser, baseURL }) => {
  test.setTimeout(240000);
  const second = await browser.newContext({ baseURL });
  const emails: string[] = [];
  const headers = { Origin: baseURL! };
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && /hydration|didn't match|hydrated/i.test(m.text()))
      errors.push(m.text().slice(0, 120));
  });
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
          caret: "initial",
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
    await expect(page.getByRole("link", { name: /Explore Studio/ })).toBeVisible();
    await screens("launch");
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
    const custom = await post({ ...job, action: "run", input: [2, -9, 10] });
    expect(custom.cases).toEqual([{ input: [2, -9, 10], expected: 3, actual: 3 }]);
    expect(
      (
        await page.request.post("/api/studio", {
          headers: { Origin: "https://example.com" },
          data: job,
        })
      ).status(),
    ).toBe(403);
    const drill = await post({ action: "drill", id: 0 });
    expect(drill.answer).toBeUndefined();
    const choice = drill.choices.indexOf(7);
    expect((await post({ action: "drill", id: 0, choice })).points).toBe(5);
    expect((await post({ action: "drill", id: 0, choice })).points).toBe(0);
    await post({ action: "drill", id: 0, choice: (choice + 1) % 4 });
    await page.goto("/studio/learn");
    await expect(page.getByRole("button", { name: /Review mistakes/ })).toBeVisible();
    await post({ action: "drill", id: 0, choice });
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
    expect(guest.state).toBe("waiting");
    const started = await post({ action: "begin", code });
    expect(started.card).toEqual((await post({ action: "check", code }, second.request)).card);
    for (let index = 0; index < 5; index++) {
      const data = { action: "answer", index, choice: 0, code };
      await post(data);
      if (!index) expect((await post(data)).round).toBe(0);
      await post(data, second.request);
    }
    expect((await post({ action: "check", code })).outcome).toBe("Draw");
    for (const kind of ["cricket", "football"]) {
      const { code } = await post({ action: "private", kind });
      const opponent = await post({ action: "join", sports: true, code }, second.request);
      expect(opponent.state).toBe("live");
      expect(opponent.kind).toBe(kind);
      const started = await post(
        { action: "answer", code, index: -1, choice: opponent.toss },
        opponent.toss === 0 ? page.request : second.request,
      );
      expect(started.attacker).toBe(0);
      const move = { action: "answer", code, index: 0, choice: 0 };
      const locked = await post(move);
      expect(locked.locked).toBe(true);
      expect(locked.board[0].pick).toBeUndefined();
      const next = await post({ ...move, choice: 1 }, second.request);
      expect(next.round).toBe(1);
      expect(next.board.map((p: { score: number }) => p.score)).toEqual(
        kind === "football" ? [1, 0] : [2, 0],
      );
      await post({ action: "leave", code });
      expect((await post({ action: "check", code }, second.request)).outcome).toBe(
        "Won by forfeit",
      );
    }
    await page.goto("/studio/labs");
    await expect(editor).toBeVisible();
    await page.getByRole("button", { name: "Run SQL" }).click();
    await expect(page.getByText("Zoe", { exact: true })).toBeVisible();
    await screens("labs");
    await page.getByRole("button", { name: "Bubble sort" }).click();
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await expect(page.getByText(/Step 1\//)).toBeVisible();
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
      if (name === "arcade")
        await expect(page.getByRole("button", { name: "Play Bracket Drop" })).toBeVisible();
      await screens(name);
      if (name === "arcade") {
        await page.getByRole("button", { name: "Play Bracket Drop" }).click();
        await expect(page.getByText(/Round 1\/5/)).toBeVisible();
      }
      if (name === "interview") {
        await page
          .getByPlaceholder("Write your answer or speaking notes")
          .fill("Compare time and memory costs.");
        await page.getByRole("button", { name: "Save privately" }).click();
        await expect(page.getByText(/1\/100 saved/)).toBeVisible();
      }
    }
    await post({ action: "bookmark", slug: "p1", on: true });
    await page.goto("/studio/saved");
    await expect(page.locator('a.sz-item[href="/studio/code/p1"]')).toBeVisible();
    await page.goto("/studio/community");
    await post({ action: "post", topic: "General", body: "Ready to practise" });
    await page.reload();
    await expect(page.getByText("Ready to practise")).toBeVisible();
    await page.getByRole("button", { name: "Reply", exact: true }).click();
    await page.locator("#compose").fill("Try the next round.");
    await page.getByRole("button", { name: "Post reply" }).click();
    await expect(page.getByText("Try the next round.")).toBeVisible();
    const discussion = page
      .locator("article.discussion")
      .filter({ hasText: "Ready to practise" })
      .first();
    await discussion.getByRole("button", { name: "Save", exact: true }).click();
    await expect(discussion.getByRole("button", { name: "Saved", exact: true })).toBeVisible();
    await page.goto("/studio/community?tab=Saved&q=next+round");
    await expect(discussion).toBeVisible();
    await discussion.getByRole("button", { name: "Edit", exact: true }).first().click();
    await page.getByLabel("Edit text").fill("Ready for another round");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Ready for another round")).toBeVisible();
    expect(errors).toEqual([]);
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
