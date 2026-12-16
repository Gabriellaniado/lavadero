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

  it("no guarda la contraseña en claro", async () => {
    const password = "una-contraseña-bien-reconocible";
    const hash = await hashPassword(password);

    expect(hash).not.toContain(password);
  });
});
