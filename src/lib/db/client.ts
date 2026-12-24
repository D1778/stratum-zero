import "server-only";

import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export function openDatabase(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error("DATABASE_URL is required to connect to Neon.");
  const pool = new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
  });
  // A dropped idle socket should not crash the server or leak connection details.
  pool.on("error", () => console.error("A Neon connection closed unexpectedly."));
  return drizzle(pool, { schema });
}

let instance: ReturnType<typeof openDatabase> | undefined;
export function database() {
  return (instance ??= openDatabase());
}
