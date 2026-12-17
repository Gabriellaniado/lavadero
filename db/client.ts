import type { PgDatabase } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<any, typeof schema>;

const globalForDb = globalThis as unknown as {
  __lavaderoDb?: Db;
};

export function getDb(): Db {
  if (globalForDb.__lavaderoDb) {
    return globalForDb.__lavaderoDb;
  }

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL no está configurada");
  }

  const client = postgres(url, { prepare: false, max: 5, idle_timeout: 20 });
  const db = drizzle(client, { schema });
  globalForDb.__lavaderoDb = db;
  return db;
}
