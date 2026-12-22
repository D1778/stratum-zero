import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import seed from "../../content/questions/level-1.json";

test("Verified admin can filter, preview, compare, import, edit and change status", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240000);
  const email = process.env.SZ_TEST_ADMIN!;
  const id = email.match(/^sz-e2e-([a-f0-9-]{36})@example\.com$/)?.[1];
  if (!id || !baseURL) throw Error("Expected isolated Playwright admin");
  const fixture = (action: string) =>
    execFileSync(
      process.execPath,
      [
        "--conditions=react-server",
        "--import",
        "tsx",
        "tests/e2e/admin-fixture.ts",
        action,
        id,
      ],
      { timeout: 45000 },
    );
  const url = "/api/admin/questions";
  const testQuestion = {
    ...seed[0],
    id: "qa-" + id,
    status: "draft",
    prompt: "Temporary sample for the question editor",
  };
  const req = page.request;
  const buttons = (name: string) => page.getByRole("button", { name, exact: true });
  const snap = async (name: string) => {
    for (const [width, height] of [
      [390, 844],
      [1440, 900],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await page.locator(".brand img").evaluate((el) => (el as HTMLImageElement).decode());
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (width !== 320)
        await page.screenshot({
          path: "tests/e2e/__screenshots__/admin-" + name + "-" + width + "x" + height + ".jpg",
          animations: "disabled",
          quality: 90,
        });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  };
  try {
    const created = await req.post("/api/auth/sign-up/email", {
      headers: { Origin: baseURL },
      data: { email, name: "Demo Player", password: randomUUID() },
    });
    expect(created.ok()).toBeTruthy();
    expect((await req.get(url)).status()).toBe(403);
    fixture("verify");
    await page.goto("/admin/questions");
    await expect(page.getByRole("heading", { name: "Question bank" })).toBeVisible();
    await snap("bank");
    await page.getByRole("button", { name: /^Draft/ }).click();
    await page.getByLabel("Levels").selectOption("1");
    await page.getByLabel("Types").selectOption("mcq");
    await page.getByLabel("Categories").selectOption("current_affairs");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await page.locator("button[aria-label^='Preview']").first().click();
    await expect(page.locator(".right")).toBeVisible();
    await snap("preview");
    await buttons("Close").click();
    await buttons("Import JSON").click();
    const file = page.locator("input[type=file]");
    const choose = (items: unknown[]) =>
      file.setInputFiles({
        name: "sample.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(items)),
      });
    await choose([{ id: "invalid" }]);
    await expect(page.locator("dialog [role=alert]")).toContainText("pack.0.level");
    await choose([testQuestion]);
    await expect(page.getByText(/1 new/)).toBeVisible();
    await expect(page.getByText("Review changes")).toBeVisible();
    await expect(page.locator("dialog [role=alert]")).toHaveCount(0);
    expect(
      (
        await req.post(url, {
          headers: { Origin: baseURL },
          data: { action: "apply", pack: [testQuestion], token: "0".repeat(64) },
        })
      ).status(),
    ).toBe(409);
    expect(
      (await (await req.get(url)).json()).some((q: { id: string }) => q.id === testQuestion.id),
    ).toBe(false);
    await snap("import");
    await buttons("Apply changes").click();
    await expect(page.getByText(/Import complete/)).toBeVisible({ timeout: 40000 });
    await page.goto("/admin/questions");
    await page.getByLabel("Search questions").fill(testQuestion.id);
    await buttons("Edit " + testQuestion.id).click();
    await page
      .getByLabel("Prompt")
      .fill("Which HTTP status means a requested page was not found?");
    await snap("editor");
    await buttons("Save changes").click();
    await expect(page.getByText("Question saved as draft.")).toBeVisible();
    await expect(page.getByText(/^Which HTTP status means a requested/)).toBeVisible();
    for (const [action, status] of [
      ["Publish", "published"],
      ["Retire", "retired"],
    ]) {
      await buttons("Preview " + testQuestion.id).click();
      await buttons(action).click();
      await expect(page.getByText("Question saved as " + status + ".")).toBeVisible();
      await expect(page.locator("tbody .state")).toHaveText(new RegExp(status, "i"));
    }
  } finally {
    fixture("cleanup");
  }
});
