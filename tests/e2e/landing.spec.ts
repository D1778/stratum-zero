import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";

const sizes = [
  [360, 740],
  [390, 844],
  [768, 1024],
  [1440, 900],
] as const;

async function capture(page: Page, state: string) {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("Expected a fixed viewport.");
  await page.evaluate(async () => {
    await document.fonts.ready;
    const sprite = new Image();
    sprite.src = "/strata.webp";
    await sprite.decode();
  });
  await page.screenshot({
    path: join(
      "tests/e2e/__screenshots__",
      `${state}-${viewport.width}x${viewport.height}.jpg`,
    ),
    animations: "disabled",
    fullPage: true,
    quality: 92,
  });
}

async function checkLayout(page: Page, width: number) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const fit = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    smallTargets: [...document.querySelectorAll("button, a")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.width < 44 || r.height < 44);
    }).length,
    overlap: [...document.querySelectorAll(".level")].some((el) => {
      const chip = el.querySelector(".chip")!.getBoundingClientRect();
      const arrow = el.querySelector(".level-arrow")!.getBoundingClientRect();
      return chip.right > arrow.left;
    }),
  }));
  expect(fit, `Viewport width ${width}`).toEqual({ width, smallTargets: 0, overlap: false });
}

for (const [width, height] of sizes) {
  test(`Landing page at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("STRATUM ZERO");
    await expect(page.getByRole("button", { name: /Choose Stratum/ })).toHaveCount(3);
    await checkLayout(page, width);
    await capture(page, "landing");

    if (width === 390 || width === 1440) {
      const help = page.getByRole("button", { name: "How to play" });
      await help.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await capture(page, "instructions");
      await page.keyboard.press("Escape");
      await expect(help).toBeFocused();

      const core = page.getByRole("button", { name: /Core/ });
      if (width === 1440) {
        await core.hover();
        await capture(page, "hover");
        await page.mouse.move(0, 0);
      }
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await expect(core).toBeFocused();
      await capture(page, "focus");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/\/sign-up$/);
      await expect(page.getByText(/Stratum II · Core · Medium/)).toBeVisible();
      await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
      await page.getByRole("link", { name: "Back to levels" }).click();
      await expect(core).toHaveAttribute("aria-pressed", "true");
      await page.mouse.move(0, 0);
      await capture(page, "selected");
    }
  });
}

test("Mouse selection persists on refresh and can be replaced", async ({ page, context }) => {
  await page.goto("/");
  for (const [name, value] of [
    ["Surface", "1"],
    ["Abyss", "3"],
    ["Core", "2"],
  ]) {
    const target = page.getByRole("button", { name: new RegExp(name) });
    await target.click();
    await expect(page).toHaveURL(/\/sign-up$/);
    expect(
      (await context.cookies()).find((cookie) => cookie.name === "sz_level"),
    ).toMatchObject({
      value,
      httpOnly: true,
      path: "/",
      sameSite: "Lax",
    });
    await page.reload();
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Back to levels" }).click();
    await expect(target).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { pressed: true })).toHaveCount(1);
  }
});

test("A direct sign-up visit with an invalid cookie is recoverable", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "sz_level", value: "invalid", url: baseURL! }]);
  await page.goto("/sign-up");
  await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();
  await expect(page.getByText(/Stratum (I|II|III) /)).toHaveCount(0);
  await page.getByRole("link", { name: "Back to levels" }).click();
  await expect(page.getByRole("button", { pressed: true })).toHaveCount(0);
});

for (const [width, height] of [
  [320, 568],
  [720, 900],
  [721, 910],
  [1024, 768],
  [1920, 1080],
  [2560, 1440],
]) {
  test(`Layout and touch targets at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await checkLayout(page, width);
  });
}

test.describe("Touch and reduced motion", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true, reducedMotion: "reduce" });
  test("No motion is required to choose a level", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.getByRole("button", { name: "How to play" }).tap();
    await page.getByRole("button", { name: "Got it" }).tap();
    await page.getByRole("button", { name: /Abyss/ }).tap();
    await expect(page.getByText("Stratum III · Abyss · Hard")).toBeVisible();
  });
});
