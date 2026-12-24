import { and, eq } from "drizzle-orm";
import { openDatabase } from "../../src/lib/db/client";
import { user, questions } from "../../src/lib/db/schema";
// Operate only on the random fixture created by this Playwright run.
async function fixture() {
  const [action, id] = process.argv.slice(2);
  const email = "sz-e2e-" + id + "@example.com";
  if (!/^[a-f0-9-]{36}$/.test(id) || email !== process.env.SZ_TEST_ADMIN)
    throw Error("Invalid fixture");
  const db = openDatabase();
  try {
    const match = and(eq(user.email, email), eq(user.name, "Demo Player"));
    await db.transaction(async (tx) => {
      if (action === "verify") await tx.update(user).set({ emailVerified: true }).where(match);
      else if (action === "cleanup") {
        await tx.delete(questions).where(eq(questions.id, "qa-" + id));
        await tx.delete(user).where(match);
      }
    });
  } finally {
    await db.$client.end();
  }
}
fixture().catch(() => {
  console.error("Admin test fixture operation failed.");
  process.exitCode = 1;
});
