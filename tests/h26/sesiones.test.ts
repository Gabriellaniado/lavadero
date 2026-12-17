import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { sesiones } from "@/db/schema";
import {
  crearSesion,
  DURACION_SESION_S,
  revocarSesion,
  sesionVigente,
} from "@/lib/sesiones";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

let db: Db;
let lavaderoId: number;
const t0 = new Date("2026-01-10T12:00:00Z");
const en = (ms: number) => new Date(t0.getTime() + ms);
const DURACION_MS = DURACION_SESION_S * 1000;

beforeEach(async () => {
  db = await crearDbDeTest();
  lavaderoId = (await crearLavadero(db)).id;
});

describe("sesiones", () => {
  it("la sesión creada es vigente sólo para su lavadero", async () => {
    const otro = await crearLavadero(db);
    const id = await crearSesion(db, lavaderoId, t0);
    expect(await sesionVigente(db, id, lavaderoId, t0)).toBe(true);
    expect(await sesionVigente(db, id, otro.id, t0)).toBe(false);
    expect(await sesionVigente(db, "inexistente", lavaderoId, t0)).toBe(false);
  });

  it("vence a los 30 días", async () => {
    expect(DURACION_SESION_S).toBe(30 * 24 * 60 * 60);
    const id = await crearSesion(db, lavaderoId, t0);
    expect(await sesionVigente(db, id, lavaderoId, en(DURACION_MS - 1000))).toBe(true);
    expect(await sesionVigente(db, id, lavaderoId, en(DURACION_MS + 1000))).toBe(false);
  });

  it("revocar una no cierra la otra de la misma cuenta", async () => {
    const uno = await crearSesion(db, lavaderoId, t0);
    const dos = await crearSesion(db, lavaderoId, t0);
    expect(uno).not.toBe(dos);
    await revocarSesion(db, uno);
    expect(await sesionVigente(db, uno, lavaderoId, t0)).toBe(false);
    expect(await sesionVigente(db, dos, lavaderoId, t0)).toBe(true);
  });

  it("crear una sesión borra las vencidas", async () => {
    await crearSesion(db, lavaderoId, t0);
    const nueva = await crearSesion(db, lavaderoId, en(DURACION_MS + 1000));
    expect((await db.select().from(sesiones)).map((s) => s.id)).toEqual([nueva]);
  });
});
