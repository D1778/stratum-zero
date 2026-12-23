import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [390, 844],
  [1440, 900],
  [320, 568],
  [640, 320],
]) {
  test("Robot intro fits and can be skipped at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "commit" });
    const splash = page.locator(".sz-intro");
    await expect(splash).toBeVisible();
    await splash.evaluate((el) => {
      for (const animation of el.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = 1150;
      }
    });
    await page.evaluate(() => document.fonts.ready);
    const box = await splash.locator(".sz-boot-panel").boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
    const rings = splash.locator(".sz-orbit");
    await expect(rings).toHaveCount(2);
    expect(
      await rings.evaluateAll((nodes) =>
        nodes.map((node) => getComputedStyle(node).animationDirection),
      ),
    ).toEqual(["normal", "reverse"]);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: "tests/e2e/__screenshots__/loading-" + width + "x" + height + ".jpg",
        quality: 89,
        caret: "initial",
      });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (width === 390) await page.keyboard.press("Escape");
    else await page.getByRole("button", { name: "Skip intro" }).click();
    await expect(splash).toHaveCount(0, { timeout: 2000 });
    await expect(page.getByRole("button", { name: /Choose Stratum/ })).toHaveCount(3);
  });
}
test("Home intro finishes automatically and stays away on internal navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".sz-intro")).toHaveCount(0, { timeout: 5000 });
  await page.getByRole("button", { name: /Choose Stratum I .*Surface/ }).click();
  await page.getByRole("link", { name: "Back to levels" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("STRATUM ZERO");
  await expect(page.locator(".sz-intro")).toHaveCount(0);
});
test("Reduced motion and the lightweight setting skip the intro", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".sz-intro")).not.toBeVisible();
  await page.evaluate(() => localStorage.setItem("sz-lightweight", "1"));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator(".sz-intro")).toHaveCount(0, { timeout: 1800 });
});
