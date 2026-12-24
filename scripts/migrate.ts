import { migrate } from "drizzle-orm/neon-serverless/migrator";
import { openDatabase } from "../src/lib/db/client";
import { loadEnvironment } from "./environment";

async function main() {
  loadEnvironment();
  const db = openDatabase();
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    console.log("Database migrations are up to date.");
  } finally {
    await db.$client.end();
  }
}

main().catch((error: unknown) => {
  const cause = error instanceof Error ? (error.cause ?? error) : null;
  const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
  console.error(
    "Migration failed. Check DATABASE_URL, connectivity and database permissions.",
    /^[A-Z0-9_]+$/.test(code) ? code : "",
  );
  process.exitCode = 1;
});
