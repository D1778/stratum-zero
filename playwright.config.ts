import { defineConfig } from "@playwright/test";
import { loadEnvironment } from "./scripts/environment";

loadEnvironment();
const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 90000,
  expect: { timeout: 20000 },
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
    // OAuth redirects and credentials must not be persisted in traces.
    trace: "off",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next ${process.env.PLAYWRIGHT_PRODUCTION ? "start" : "dev"} -H 127.0.0.1 -p ${port}`,
    env: { BETTER_AUTH_URL: baseURL, NEXT_PUBLIC_APP_URL: baseURL },
    url: baseURL,
    timeout: 180000,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
  },
});
