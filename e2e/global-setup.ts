import { execFileSync } from "node:child_process";
import path from "node:path";
import postgres from "postgres";
import { assertE2e, baseDatabaseUrl, E2E_DB, e2eDatabaseUrl } from "./env";

export default async function globalSetup(): Promise<void> {
  assertE2e(E2E_DB);

  const admin = postgres(baseDatabaseUrl, { max: 1 });
  try {
    const filas = await admin`select 1 from pg_database where datname = ${E2E_DB}`;
    if (filas.length === 0) {
      await admin.unsafe(`CREATE DATABASE "${E2E_DB}"`);
    }
  } finally {
    await admin.end();
  }

  // dotenv no pisa variables ya definidas: los dos scripts van contra la base e2e.
  const opciones = {
    cwd: path.resolve(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: e2eDatabaseUrl },
    stdio: "inherit" as const,
  };
  execFileSync("npm", ["run", "db:migrate"], opciones);
  execFileSync("npm", ["run", "db:seed"], opciones);
}
