import { describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { registrarExito, registrarIntento } from "@/lib/intentos-login";
import { crearSesion, revocarSesion, sesionVigente } from "@/lib/sesiones";

// Doble permisivo: cualquier cadena de Drizzle resuelve a `filas`. El SQL se prueba en integración.
function dbQueDevuelve(filas: unknown[]): Db {
  const nodo: unknown = new Proxy(function () {}, {
    get: (_t, prop) =>
      prop === "then"
        ? (ok: (v: unknown) => unknown) => ok(filas)
        : prop === "transaction"
          ? (cb: (tx: unknown) => unknown) => cb(nodo)
          : nodo,
    apply: () => nodo,
  });
  // El objeto externo no es thenable: sólo lo son las consultas.
  return {
    select: nodo, insert: nodo, update: nodo, delete: nodo, execute: nodo,
    transaction: (cb: (tx: unknown) => unknown) => cb(dbQueDevuelve(filas)),
  } as unknown as Db;
}
const ahora = new Date("2026-01-10T12:00:00Z");
const ip = "203.0.113.1";
const conteo = (intentos: number) => [
  { usuario: `u:ana|${ip}`, intentos },
  { usuario: `ip:${ip}`, intentos },
];

describe("intentos-login", () => {
  it.each([[1, true], [99, false]])("con %i intentos contados devuelve %s", async (n, esperado) => {
    expect(await registrarIntento(dbQueDevuelve(conteo(n)), "ana", ip, ahora)).toBe(esperado);
  });

  it("registrarExito resuelve sin valor", async () => {
    await expect(registrarExito(dbQueDevuelve([]), "ana", ip)).resolves.toBeUndefined();
  });
});

describe("sesiones", () => {
  it("crearSesion devuelve ids aleatorios de 32 bytes", async () => {
    const a = await crearSesion(dbQueDevuelve([]), 1, ahora);
    const b = await crearSesion(dbQueDevuelve([]), 1, ahora);
    expect(a).not.toBe(b);
    // hex = 64 caracteres, base64url = 43
    expect(a).toMatch(/^([0-9a-f]{64}|[A-Za-z0-9_-]{43})$/);
  });

  it.each([
    [[{ id: "s1" }], true],
    [[], false],
  ])("sesionVigente con filas %j → %s", async (filas, esperado) => {
    expect(await sesionVigente(dbQueDevuelve(filas), "s1", 1, ahora)).toBe(esperado);
  });

  it("revocarSesion resuelve sin valor", async () => {
    await expect(revocarSesion(dbQueDevuelve([]), "s1")).resolves.toBeUndefined();
  });
});
