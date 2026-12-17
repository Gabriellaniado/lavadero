import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { intentosLogin } from "@/db/schema";
import {
  MAX_FALLOS_IP,
  MAX_INTENTOS,
  registrarExito,
  registrarIntento,
  VENTANA_MS,
} from "@/lib/intentos-login";
import { crearDbDeTest } from "../helpers/db";

let db: Db;
const A = "203.0.113.1";
const B = "203.0.113.2";
const t0 = new Date("2026-01-10T12:00:00Z");
const en = (ms: number) => new Date(t0.getTime() + ms);

beforeEach(async () => {
  db = await crearDbDeTest();
});

async function intentos(n: number, ahora = t0, usuario = "ana", ip = A) {
  const res: boolean[] = [];
  for (let i = 0; i < n; i++) res.push(await registrarIntento(db, usuario, ip, ahora));
  return res;
}
const cincoYNo = [true, true, true, true, true, false];

describe("intentos de login", () => {
  it("5 por usuario + IP (normalizado); el mismo usuario desde otra IP entra", async () => {
    expect(MAX_INTENTOS).toBe(5);
    expect(await intentos(3, t0, "  AnA ")).toEqual([true, true, true]);
    expect(await intentos(3)).toEqual([true, true, false]);
    expect(await registrarIntento(db, "ana", B, t0)).toBe(true);
  });

  it("20 por IP con cualquier usuario; el 21 no, y otra IP sí", async () => {
    expect(MAX_FALLOS_IP).toBe(20);
    for (let i = 0; i < 20; i++) {
      expect(await registrarIntento(db, `usuario-${i}`, A, t0)).toBe(true);
    }
    expect(await registrarIntento(db, "otro", A, t0)).toBe(false);
    expect(await registrarIntento(db, "otro", B, t0)).toBe(true);
  });

  it("la ventana arranca con el primer intento, no se extiende y vencida vuelve a 1", async () => {
    expect(VENTANA_MS).toBe(15 * 60 * 1000);
    await intentos(1);
    expect(await intentos(5, en(VENTANA_MS - 1))).toEqual([true, true, true, true, false]);
    expect(await intentos(6, en(VENTANA_MS))).toEqual(cincoYNo);
  });

  it("una ráfaga de 12 simultáneos deja pasar exactamente 5", async () => {
    const res = await Promise.all(
      Array.from({ length: 12 }, () => registrarIntento(db, "ana", A, t0)),
    );
    expect(res.filter(Boolean)).toHaveLength(5);
  });

  it("registrarExito borra la clave usuario+IP y descuenta sólo 1 de la IP", async () => {
    await intentos(3, t0, "beto");
    await intentos(5);
    await registrarExito(db, " ANA ", A);
    const filas = await db.select().from(intentosLogin);
    expect(Object.fromEntries(filas.map((f) => [f.usuario, f.intentos]))).toEqual({
      [`u:beto|${A}`]: 3,
      [`ip:${A}`]: 7,
    });
  });

  it("registrarExito nunca deja la clave IP bajo 0", async () => {
    await db.insert(intentosLogin).values({ usuario: `ip:${A}`, intentos: 0, desde: t0 });
    await registrarExito(db, "ana", A);
    const filas = await db.select().from(intentosLogin);
    expect(filas.every((f) => f.intentos >= 0)).toBe(true);
  });

  it("al registrar un intento se borran las filas con ventana vencida", async () => {
    await intentos(1, t0, "vieja", B);
    await intentos(1, en(1), "fresca", B);
    await intentos(1, en(VENTANA_MS));
    const claves = (await db.select().from(intentosLogin)).map((f) => f.usuario);
    expect(claves).not.toContain(`u:vieja|${B}`);
    expect(claves).toContain(`u:fresca|${B}`);
    expect(claves).toContain(`u:ana|${A}`);
  });
});
