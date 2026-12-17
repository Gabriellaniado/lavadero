import { describe, expect, it } from "vitest";
import { credencialesSeed, type EnvSeed } from "@/lib/seed-config";

const URL_BASE = "postgresql://lavadero:lavadero@localhost:5432/lavadero";
const vars = { SEED_USUARIO: "admin", SEED_PASSWORD: "una-clave-larga" };

describe("credencialesSeed", () => {
  it.each<[string, EnvSeed]>([
    ["sin variables", { DATABASE_URL: `${URL_BASE}_e2e` }],
    ["aun con variables", { DATABASE_URL: `${URL_BASE}_e2e`, ...vars }],
    ["con query string", { DATABASE_URL: `${URL_BASE}_e2e?sslmode=disable` }],
  ])("base terminada en _e2e, %s: demo/demo", (_caso, env) => {
    expect(credencialesSeed(env)).toEqual({ usuario: "demo", password: "demo" });
  });

  it.each<[string, string | undefined]>([
    ["localhost sin _e2e", URL_BASE],
    ["127.0.0.1 sin _e2e", "postgresql://u:p@127.0.0.1:5432/lavadero"],
    ["_e2e en el medio del nombre", `${URL_BASE}_e2e_prod`],
    ["_e2e en el host", "postgresql://u:p@db_e2e:5432/lavadero"],
    ["_e2e en el usuario", "postgresql://lavadero_e2e:p@localhost:5432/lavadero"],
    ["_e2e en la query string", `${URL_BASE}?application_name=x_e2e`],
    ["URL ausente", undefined],
    ["URL inválida", "esto no es una url_e2e"],
  ])("%s: exige las variables", (_caso, url) => {
    expect(() => credencialesSeed({ DATABASE_URL: url })).toThrow(/SEED_(USUARIO|PASSWORD)/);
    expect(credencialesSeed({ DATABASE_URL: url, ...vars })).toEqual({
      usuario: "admin",
      password: "una-clave-larga",
    });
  });

  it("recorta y pasa a minúsculas el usuario; la contraseña va tal cual", () => {
    expect(
      credencialesSeed({
        DATABASE_URL: URL_BASE,
        SEED_USUARIO: "  AdMin  ",
        SEED_PASSWORD: "  ClaVe Con Espacios  ",
      }),
    ).toEqual({ usuario: "admin", password: "  ClaVe Con Espacios  " });
  });

  it.each([undefined, "", "   "])("SEED_USUARIO %j: error que la nombra", (usuario) => {
    expect(() =>
      credencialesSeed({ DATABASE_URL: URL_BASE, ...vars, SEED_USUARIO: usuario }),
    ).toThrow(/SEED_USUARIO/);
  });

  it.each([undefined, ""])("SEED_PASSWORD %j: error que la nombra", (password) => {
    expect(() =>
      credencialesSeed({ DATABASE_URL: URL_BASE, ...vars, SEED_PASSWORD: password }),
    ).toThrow(/SEED_PASSWORD/);
  });

  it("7 caracteres: error que nombra la variable y no incluye la contraseña", () => {
    let mensaje = "";
    try {
      credencialesSeed({ DATABASE_URL: URL_BASE, ...vars, SEED_PASSWORD: "Zq9#xW7" });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toMatch(/SEED_PASSWORD/);
    expect(mensaje).not.toContain("Zq9#xW7");
  });

  it("8 caracteres alcanzan", () => {
    expect(
      credencialesSeed({ DATABASE_URL: URL_BASE, ...vars, SEED_PASSWORD: "Zq9#xW7!" }).password,
    ).toBe("Zq9#xW7!");
  });
});
