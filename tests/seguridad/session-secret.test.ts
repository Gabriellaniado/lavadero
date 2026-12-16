import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionOptions } from "@/lib/session";

const EJEMPLO = "cambia-este-secreto-por-uno-de-al-menos-32-caracteres";
const PROPIO = "un-secreto-propio-de-prueba-con-mas-de-32-caracteres";

function leer(nodeEnv: string, secret: string | undefined) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.stubEnv("SESSION_SECRET", secret);
  return sessionOptions.password;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("sessionOptions.password", () => {
  it("en producción rechaza el valor público de ejemplo", () => {
    expect(() => leer("production", EJEMPLO)).toThrow(/SESSION_SECRET/);
  });

  it("en producción acepta otro secreto de 32+ caracteres", () => {
    expect(leer("production", PROPIO)).toBe(PROPIO);
  });

  it("en desarrollo acepta el valor de ejemplo", () => {
    expect(leer("development", EJEMPLO)).toBe(EJEMPLO);
  });

  describe.each(["production", "development"])("con NODE_ENV=%s", (nodeEnv) => {
    it("lanza si falta", () => {
      expect(() => leer(nodeEnv, undefined)).toThrow(/SESSION_SECRET/);
    });

    it("lanza si tiene menos de 32 caracteres", () => {
      expect(() => leer(nodeEnv, "x".repeat(31))).toThrow(/SESSION_SECRET/);
    });
  });
});
