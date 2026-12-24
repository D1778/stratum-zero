import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Node preserves explicitly supplied values, including deployment overrides.
export function loadEnvironment() {
  if (existsSync(".env.local")) loadEnvFile(".env.local");
}
