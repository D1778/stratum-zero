import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [390, 844],
  [1440, 900],
  [320, 568],
  [640, 320],
]) {
  test(
    "Arena intro fits and counts down without a skip control at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "commit" });
      const splash = page.locator(".sz-intro");
      await expect(splash).toHaveCSS("animation-name", "sz-reveal");
      await splash.evaluate((el) => {
        for (const animation of el.getAnimations({ subtree: true })) {
          animation.pause();
          animation.currentTime = 2000;
        }
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(splash.getByRole("button")).toHaveCount(0);
      await expect(splash.getByRole("status")).toContainText("Loading sprint");
      const box = await splash.locator(".sz-boot-panel").boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
      await expect(splash.locator(".sz-runner")).toBeVisible();
      await expect(splash.locator(".sz-token")).toHaveCount(3);
      await expect(splash.locator(".sz-countdown > span > span")).toHaveCount(3);
      await expect(splash.locator(".sz-charge span")).toBeVisible();
      await expect(splash.locator(".sz-countdown > span")).toHaveCSS(
        "transform",
        "matrix(1, 0, 0, 1, 0, -32)",
      );
      await splash.evaluate((el) =>
        el.getAnimations().forEach((animation) => animation.finish()),
      );
      await expect(splash).toBeHidden();
      const cost = await page.locator(".backdrop").evaluate((el) => ({
        elements: el.querySelectorAll("*").length,
        moving: el.getAnimations({ subtree: true }).filter((a) => a.playState === "running")
          .length,
      }));
      expect(cost.elements).toBeLessThan(250);
      expect(cost.moving).toBeLessThanOrEqual(width <= 800 ? 1 : 3);
      await expect(page.getByRole("button", { name: /Choose Stratum/ })).toHaveCount(3);
    },
  );
}
test("Home intro finishes automatically and stays away on internal navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".sz-intro")).toHaveCSS("animation-duration", "3s");
  await expect(page.locator(".sz-intro")).toHaveCount(0, { timeout: 7000 });
  await page.getByRole("button", { name: /Choose Stratum I .*Surface/ }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.getByRole("link", { name: "Back to levels" })).toBeVisible();
  await expect(page.locator(".sz-optics")).toHaveCount(0);
  await expect(page.locator(".pixel-island")).toHaveCount(13);
  await page.getByRole("button", { name: "Pause arcade background" }).click();
  await expect(page.locator(".pixel-run")).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", { name: "Play arcade background" }).click();
  await expect(page.locator(".pixel-run")).toHaveCSS("animation-play-state", "running");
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
