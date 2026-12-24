import { and, eq } from "drizzle-orm";
import { openDatabase } from "../../src/lib/db/client";
import { user } from "../../src/lib/db/schema";

// Only remove a generated test identity. Foreign keys cascade to its profile and sessions.
async function cleanup() {
  const email = process.argv[2];
  if (!/^sz-e2e-[0-9a-f-]{36}@example\.com$/.test(email))
    throw new Error("Expected a test email.");
  const db = openDatabase();
  try {
    await db.transaction(async (tx) => {
      await tx.delete(user).where(and(eq(user.email, email), eq(user.name, "Demo Player")));
    });
  } finally {
    await db.$client.end();
  }
}
cleanup().catch(() => {
  console.error("Could not clean up the test account.");
  process.exitCode = 1;
});
