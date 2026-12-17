import { afterEach, expect, test, vi } from "vitest";

const postgresMock = vi.hoisted(() => vi.fn(() => ({})));

vi.mock("postgres", () => ({ default: postgresMock }));
vi.mock("drizzle-orm/postgres-js", () => ({ drizzle: () => ({}) }));

afterEach(() => {
  vi.unstubAllEnvs();
  delete (globalThis as { __lavaderoDb?: unknown }).__lavaderoDb;
});

test("H27.1: getDb crea el cliente con las opciones para el pooler de Neon", async () => {
  delete (globalThis as { __lavaderoDb?: unknown }).__lavaderoDb;
  const url = "postgres://u:p@pooler.test/db";
  vi.stubEnv("DATABASE_URL", url);

  const { getDb } = await vi.importActual<typeof import("@/db/client")>("@/db/client");
  getDb();

  expect(postgresMock).toHaveBeenCalledExactlyOnceWith(url, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
  });
});
