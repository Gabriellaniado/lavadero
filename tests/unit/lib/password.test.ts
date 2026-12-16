import { scryptSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verificarPassword } from "@/lib/password";

describe("hashPassword / verificarPassword", () => {
  it("verifica la contraseña correcta", async () => {
    const hash = await hashPassword("x");

    expect(await verificarPassword("x", hash)).toBe(true);
  });

  it("rechaza otra contraseña", async () => {
    const hash = await hashPassword("x");

    expect(await verificarPassword("y", hash)).toBe(false);
  });

  it("dos hashes de la misma contraseña son distintos y ambos verifican", async () => {
    const a = await hashPassword("x");
    const b = await hashPassword("x");

    expect(a).not.toBe(b);
    expect(await verificarPassword("x", a)).toBe(true);
    expect(await verificarPassword("x", b)).toBe(true);
  });

  const clave = (largo: number) => scryptSync("x", "sal", largo).toString("hex");
  it.each([
    ["no hex", "zz"],
    ["vacía", ""],
    ["hex válido seguido de basura", `${clave(64)}zz`],
    ["hex de largo impar", `${clave(64)}a`],
    ["más corta de lo esperado", clave(32)],
    ["de un solo byte", clave(1)],
    ["más larga de lo esperado", clave(65)],
  ])("rechaza una clave %s", async (_caso, keyHex) => {
    expect(await verificarPassword("x", `sal:${keyHex}`)).toBe(false);
  });

  it("no guarda la contraseña en claro", async () => {
    const password = "una-contraseña-bien-reconocible";
    const hash = await hashPassword(password);

    expect(hash).not.toContain(password);
  });
});
