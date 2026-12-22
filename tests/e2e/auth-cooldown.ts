import type { Locator } from "@playwright/test";
import { setTimeout as delay } from "node:timers/promises";

// All browser tests share one loopback address. Respect the server's cooldown
// once, without changing auth settings or retrying any other kind of failure.
export async function withAuthCooldown<
  T extends {
    status(): number;
    headers(): Record<string, string>;
  },
>(send: () => Promise<T>): Promise<T> {
  const result = await send();
  if (result.status() !== 429) return result;
  const seconds = Number(result.headers()["retry-after"] ?? 11);
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 60) return result;
  console.log("Auth returned 429. Waiting", seconds, "seconds before one retry.");
  await delay((seconds + 1) * 1000);
  return send();
}

export async function submitCredentials(button: Locator, action: "sign-in" | "sign-up") {
  const result = await withAuthCooldown(async () => {
    const response = button
      .page()
      .waitForResponse(
        (r) =>
          r.request().method() === "POST" && r.url().endsWith("/api/auth/" + action + "/email"),
        { timeout: 45000 },
      );
    await button.click();
    return response;
  });
  if (result.status() === 429) throw new Error("Auth still rate limited after cooldown.");
}
