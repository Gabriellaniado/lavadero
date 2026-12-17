import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import {
  limpiarIntentos,
  MAX_INTENTOS,
  registrarIntento,
  VENTANA_MS,
} from "@/lib/intentos-login";
import { crearDbDeTest } from "../helpers/db";

let db: Db;
const t0 = new Date("2026-01-10T12:00:00Z");
const en = (ms: number) => new Date(t0.getTime() + ms);

beforeEach(async () => {
  db = await crearDbDeTest();
});

async function intentos(n: number, ahora = t0, usuario = "ana") {
  const res: boolean[] = [];
  for (let i = 0; i < n; i++) res.push(await registrarIntento(db, usuario, ahora));
  return res;
}
const cincoYNo = [true, true, true, true, true, false];

describe("registrarIntento", () => {
  it("permite 5 y no el 6º", async () => {
    expect(MAX_INTENTOS).toBe(5);
    expect(await intentos(6)).toEqual(cincoYNo);
  });

  it("la ventana arranca con el primer intento y no se extiende", async () => {
    expect(VENTANA_MS).toBe(15 * 60 * 1000);
    await intentos(1);
    expect(await intentos(5, en(VENTANA_MS - 1))).toEqual([true, true, true, true, false]);
    expect(await registrarIntento(db, "ana", en(VENTANA_MS))).toBe(true);
  });

  it("vencida, el contador vuelve a 1", async () => {
    await intentos(6);
    expect(await intentos(6, en(VENTANA_MS))).toEqual(cincoYNo);
  });

  it("mayúsculas y espacios comparten contador", async () => {
    await intentos(3, t0, "  AnA ");
    expect(await intentos(3, t0, "ana")).toEqual([true, true, false]);
  });

  it("usuarios distintos no comparten contador", async () => {
    await intentos(6);
    expect(await registrarIntento(db, "beto", t0)).toBe(true);
  });

  it("un usuario que no existe en lavaderos cuenta igual", async () => {
    // La base recién creada no tiene ningún lavadero.
    expect(await intentos(6, t0, "fantasma")).toEqual(cincoYNo);
  });

  it("una ráfaga de 12 simultáneos deja pasar exactamente 5", async () => {
    const res = await Promise.all(
      Array.from({ length: 12 }, () => registrarIntento(db, "ana", t0)),
    );
    expect(res.filter(Boolean)).toHaveLength(5);
  });
});

describe("limpiarIntentos", () => {
  it("destraba al usuario, normalizándolo", async () => {
    await intentos(6);
    await limpiarIntentos(db, " ANA ");
    expect(await intentos(6)).toEqual(cincoYNo);
  });

  it("no toca el contador de otro usuario", async () => {
    await intentos(6);
    await limpiarIntentos(db, "beto");
    expect(await registrarIntento(db, "ana", t0)).toBe(false);
  });
});
