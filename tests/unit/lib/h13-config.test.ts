import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const leer = (archivo: string) =>
  fs.readFileSync(path.resolve(process.cwd(), archivo), "utf8");

describe("docker-compose.yml", () => {
  it("publica Postgres sólo en 127.0.0.1", () => {
    const compose = leer("docker-compose.yml");
    expect(compose).toMatch(/^\s*-\s*["']?127\.0\.0\.1:5432:5432["']?\s*$/m);
    expect(compose).not.toMatch(/^\s*-\s*["']?5432:5432["']?\s*$/m);
  });
});

describe(".env.example", () => {
  it("SESSION_SECRET viene sin valor", () => {
    expect(leer(".env.example")).toMatch(/^SESSION_SECRET=[ \t]*$/m);
  });

  it.each(["openssl rand -hex 32", "SEED_USUARIO", "SEED_PASSWORD"])("menciona %s", (texto) => {
    expect(leer(".env.example")).toContain(texto);
  });
});
