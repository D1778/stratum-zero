import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./scripts/environment";

loadEnvironment();
// The isolated server never inherits the real administrator list.
const testAdmin = (process.env.SZ_TEST_ADMIN ??= "sz-e2e-" + randomUUID() + "@example.com");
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
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
      // Tests only visit the local app. Keep the browser off external services.
      args: [
        "--disable-background-networking",
        "--disable-component-update",
        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
      ],
    },
    // OAuth redirects and credentials must not be persisted in traces.
    trace: "off",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next ${process.env.PLAYWRIGHT_PRODUCTION ? "start" : "dev"} -H 127.0.0.1 -p ${port}`,
    env: { BETTER_AUTH_URL: baseURL, NEXT_PUBLIC_APP_URL: baseURL, ADMIN_EMAILS: testAdmin },
    url: baseURL,
    timeout: 180000,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
  },
});
