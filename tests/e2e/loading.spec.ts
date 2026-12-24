import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [390, 844],
  [1440, 900],
  [320, 568],
  [640, 320],
]) {
  test(
    "Airlock intro fits and counts down without a skip control at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/", { waitUntil: "commit" });
      const splash = page.locator(".sz-intro");
      await expect(splash).toBeVisible();
      await splash.evaluate((el) => {
        for (const animation of el.getAnimations({ subtree: true })) {
          animation.pause();
          animation.currentTime = 2000;
        }
      });
      await page.evaluate(() => document.fonts.ready);
      await expect(splash.getByRole("button")).toHaveCount(0);
      await expect(splash.getByRole("status")).toContainText("Loading…");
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
      await expect(splash.locator(".sz-leaf")).toHaveCount(12);
      const plate = await splash.evaluate(async (el) => {
        const src = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
        if (!src) return 0;
        const image = new Image();
        image.src = src;
        await image.decode();
        return image.naturalWidth;
      });
      expect(plate).toBe(width <= 800 ? 900 : 1600);
      const sample = async (time: number) =>
        splash.evaluate((el, t) => {
          for (const a of el.getAnimations({ subtree: true })) {
            a.pause();
            a.currentTime = t;
          }
          const counter = el.querySelector(".sz-countdown")!.getBoundingClientRect();
          const digits = Array.from(el.querySelectorAll(".sz-countdown > span > span"));
          const track = el.querySelector(".sz-charge")!;
          return {
            seconds: digits.find(
              (d) => Math.abs(d.getBoundingClientRect().top - counter.top) < 1,
            )?.textContent,
            progress:
              track.firstElementChild!.getBoundingClientRect().width /
              track.getBoundingClientRect().width,
            aperture: getComputedStyle(el.querySelector(".sz-leaf span")!).clipPath,
            diameter: el.querySelector(".sz-casing")!.getBoundingClientRect().width,
          };
        }, time);
      const capture = async (prefix: string) => {
        if (width === 390 || width === 1440)
          await page.screenshot({
            path: "tests/e2e/__screenshots__/loading-" + prefix + width + "x" + height + ".jpg",
            quality: 86,
            caret: "initial",
          });
      };
      const start = await sample(400);
      expect(start.seconds).toBe("00:05");
      expect(start.progress).toBeCloseTo(0.08);
      await capture("unlock-");
      const middle = await sample(2100);
      expect(middle.seconds).toBe("00:03");
      expect(middle.progress).toBeCloseTo(0.42);
      await capture("");
      expect(middle.aperture).not.toBe(start.aperture);
      expect(middle.diameter).toBeGreaterThan(start.diameter);
      await page.mouse.click(width / 2, height / 2);
      for (const key of ["Escape", "Enter", "Space", "Tab"]) await page.keyboard.press(key);
      await expect(splash).toBeVisible();
      const end = await sample(4300);
      expect(end.seconds).toBe("00:01");
      expect(end.progress).toBeCloseTo(0.86);
      await capture("descent-");
      await expect(splash.locator(".sz-casing")).toHaveCSS("opacity", "0");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await splash.evaluate((el) =>
        el.getAnimations().forEach((animation) => animation.finish()),
      );
      await expect(splash).toHaveCount(0, { timeout: 2000 });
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
  await expect(page.locator(".sz-intro")).toHaveCSS("animation-duration", "5s");
  await expect(page.locator(".sz-intro")).toHaveCount(0, { timeout: 7000 });
  await page.getByRole("button", { name: /Choose Stratum I .*Surface/ }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.getByRole("link", { name: "Back to levels" })).toBeVisible();
  await expect(page.locator(".sz-optics")).toHaveCount(0);
  expect(
    await page
      .locator(".backdrop")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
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
