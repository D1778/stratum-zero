import { defineConfig } from "drizzle-kit";
import { loadEnvironment } from "./scripts/environment";
loadEnvironment();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  strict: true,
});
