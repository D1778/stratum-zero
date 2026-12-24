import { readFileSync } from "node:fs";
import { count, sql } from "drizzle-orm";
import { loadEnvironment } from "./environment";
import { packSchema } from "../src/lib/game/question";
import { openDatabase } from "../src/lib/db/client";
import { questions, badges } from "../src/lib/db/schema";
import { upsertQuestions } from "../src/lib/db/queries/questions";
const rewards = [
  ["first-descent", "First Descent", "Complete your first sprint."],
  ["flawless", "Flawless", "Answer all ten correctly without hints."],
  [
    "bug-slayer",
    "Bug Slayer",
    "Answer five consecutive debugging questions correctly across sprints.",
  ],
  ["comeback", "Comeback", "Win three mini-games in one sprint."],
  ["abyss-walker", "Abyss Walker", "Complete a Stratum III sprint."],
  [
    "lightspeed",
    "Lightspeed",
    "Answer five correctly in one sprint with at least 75% of the time left on each.",
  ],
].map(([key, name, description]) => ({ key, name, description }));
async function main() {
  loadEnvironment();
  const packs = [1, 2, 3].flatMap((level) => {
    const pack = packSchema.parse(
      JSON.parse(readFileSync("content/questions/level-" + level + ".json", "utf8")),
    );
    if (pack.length !== 60 || pack.some((q) => q.level !== level))
      throw Error("Check the level and count in pack " + level);
    return pack;
  });
  const all = packSchema.parse(packs);
  const db = openDatabase();
  try {
    await db.transaction(async (tx) => {
      await upsertQuestions(tx, all);
      await tx
        .insert(badges)
        .values(rewards)
        .onConflictDoUpdate({
          target: badges.key,
          set: { name: sql`excluded.name`, description: sql`excluded.description` },
        });
    });
    const { level, type, status } = questions;
    console.table(
      await db
        .select({ level, type, status, count: count() })
        .from(questions)
        .groupBy(level, type, status)
        .orderBy(level, type, status),
    );
    console.log("Badges:", (await db.select({ count: count() }).from(badges))[0].count);
  } finally {
    await db.$client.end();
  }
}
main().catch((err: unknown) => {
  if (
    err instanceof Error &&
    (err.name === "ZodError" || err.message.startsWith("Check the level"))
  )
    console.error(err.message);
  else console.error("Seed failed. Check Neon connectivity, migrations and configuration.");
  process.exitCode = 1;
});
