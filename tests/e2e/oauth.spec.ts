import { expect, test } from "@playwright/test";

for (const provider of ["github", "google"] as const) {
  test(`${provider} uses the correct redirect or stays hidden without credentials`, async ({
    page,
    request,
    baseURL,
  }) => {
    await page.goto("/sign-in");
    const key = provider.toUpperCase();
    const id = process.env[key + "_CLIENT_ID"]?.trim();
    const ready = !!(id && process.env[key + "_CLIENT_SECRET"]?.trim());
    const button = page.getByRole("button", {
      name: new RegExp("Continue with " + provider, "i"),
    });
    await expect(button).toHaveCount(ready ? 1 : 0);
    if (!ready) return;
    // Check Better Auth's redirect locally. Do not follow it or authorize a real account.
    const response = await request.post("/api/auth/sign-in/social", {
      headers: { Origin: baseURL! },
      data: { provider, callbackURL: "/play", disableRedirect: true },
      maxRedirects: 0,
    });
    expect(response.ok()).toBe(true);
    const target = new URL((await response.json()).url);
    expect(target.protocol).toBe("https:");
    expect(target.hostname).toBe(provider === "github" ? "github.com" : "accounts.google.com");
    expect(target.searchParams.get("redirect_uri")).toBe(
      baseURL + "/api/auth/callback/" + provider,
    );
    expect(target.searchParams.get("client_id") === id).toBe(true);
    expect(!!target.searchParams.get("state")).toBe(true);
  });
}

test("Small screens fit the auth form and allow switching modes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/sign-up");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page.getByLabel("Display name")).toBeVisible();
});
