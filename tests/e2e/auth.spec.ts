import { submitCredentials } from "./auth-cooldown";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

async function capture(page: Page, state: string) {
  const viewport = page.viewportSize()!;
  await page.evaluate(async () => {
    await document.fonts.ready;
    const art = new Image();
    art.src = "/strata.webp";
    await art.decode();
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  await page.screenshot({
    path: `tests/e2e/__screenshots__/${state}-${viewport.width}x${viewport.height}.jpg`,
    fullPage: true,
    animations: "disabled",
    quality: 92,
  });
}

test("Guests are redirected on private pages and get JSON errors from protected APIs", async ({
  request,
}) => {
  for (const path of [
    "/play",
    "/profile",
    "/leaderboard",
    "/sprint/example/summary",
    "/admin/questions",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(/\/sign-in$/);
  }
  for (const path of [
    "/api/me",
    "/api/leaderboard",
    "/api/admin/questions",
    "/api/auth-example",
  ]) {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
    expect(await response.json()).toHaveProperty("error");
  }
  expect((await request.get("/api/auth/get-session")).ok()).toBe(true);
});

for (const [width, height] of [
  [390, 844],
  [1440, 900],
]) {
  test(`Email and password flow at ${width}×${height}`, async ({ page, context }) => {
    test.setTimeout(180000);
    const email = "sz-e2e-" + randomUUID() + "@example.com";
    const password = randomUUID();
    await page.setViewportSize({ width, height });
    try {
      await page.goto("/");
      await page.getByRole("button", { name: /Core/ }).click();
      await expect(page).toHaveURL(/\/sign-up$/);
      await expect(page.getByText("Stratum II · Core · Medium")).toBeVisible();
      await capture(page, "sign-up");
      const create = page.getByRole("button", { name: "Create account" });
      await create.click();
      await expect(page.getByText("Enter a valid email address.")).toBeVisible();
      await capture(page, "sign-up-validation");
      await page.getByLabel("Display name").fill("Demo Player");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await submitCredentials(create, "sign-up");
      await expect(page).toHaveURL(/\/play$/, { timeout: 45000 });
      await expect(page.getByText("Signed in as Demo Player")).toBeVisible();
      await expect(page.getByText("Level 2 · Medium")).toBeVisible();
      expect((await context.cookies()).some((c) => c.name === "sz_level")).toBe(false);
      await capture(page, "play");
      expect((await page.request.get("/api/admin/questions")).status()).toBe(403);
      await page.reload();
      await page.getByRole("link", { name: "Change level" }).click();
      await expect(page).toHaveURL(/\/$/);
      await page.getByRole("button", { name: /Abyss/ }).click();
      await expect(page).toHaveURL(/\/play$/);
      await expect(page.getByText("Level 3 · Hard")).toBeVisible();
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL(/\/sign-in$/);
      await capture(page, "sign-in");
      await page.goto("/play");
      await expect(page).toHaveURL(/\/sign-in$/);
      const login = page.getByRole("button", { name: "Sign in", exact: true });
      await login.click();
      await expect(page.getByText("Enter your password.")).toBeVisible();
      await capture(page, "sign-in-validation");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill("wrong password");
      await submitCredentials(login, "sign-in");
      await expect(page.getByText(/Email or password is incorrect/)).toBeVisible();
      await page.getByLabel("Password", { exact: true }).fill(password);
      await submitCredentials(login, "sign-in");
      await expect(page).toHaveURL(/\/play$/, { timeout: 45000 });
      await expect(page.getByText("Level 3 · Hard")).toBeVisible();
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL(/\/sign-in$/);
    } finally {
      execFileSync(
        process.execPath,
        ["--conditions=react-server", "--import", "tsx", "tests/e2e/cleanup.ts", email],
        { timeout: 45000 },
      );
    }
  });
}
