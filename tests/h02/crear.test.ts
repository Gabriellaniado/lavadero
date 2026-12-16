import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, pedidos } from "@/db/schema";
import { crearPedido } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero, crearPedidoDeTest } from "../helpers/db";

let db: Db;
let lavaderoId: number;
let otroId: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  lavaderoId = (await crearLavadero(db)).id;
  otroId = (await crearLavadero(db)).id;
});

describe("numeración y estado", () => {
  it("los dos primeros pedidos son 1 y 2, en estado recibido", async () => {
    const a = await crearPedido(db, lavaderoId, { nombre: "Ana", total: 1000 });
    const b = await crearPedido(db, lavaderoId, { nombre: "Beto", total: 2000 });

    expect([a.numero, b.numero]).toEqual([1, 2]);
    const filas = await db.select().from(pedidos);
    expect(filas).toHaveLength(2);
    expect(filas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: a.id, lavaderoId, numero: 1, total: 1000, estado: "recibido" }),
        expect.objectContaining({ id: b.id, lavaderoId, numero: 2, total: 2000, estado: "recibido" }),
      ]),
    );
  });

  it("otro lavadero arranca en 1", async () => {
    await crearPedido(db, lavaderoId, { nombre: "Ana", total: 1000 });
    await crearPedido(db, lavaderoId, { nombre: "Ana", total: 1000 });
    const otro = await crearPedido(db, otroId, { nombre: "Caro", total: 500 });
    expect(otro.numero).toBe(1);
  });

  it("10 llamadas simultáneas dan los números 1 a 10", async () => {
    const res = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        crearPedido(db, lavaderoId, { nombre: `Cliente ${i}`, total: 100 }),
      ),
    );
    expect(res.map((r) => r.numero).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
  });
});

describe("cliente", () => {
  it("guarda el teléfono normalizado", async () => {
    await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "011 15-2345-6789", total: 1000 });
    const filas = await db.select().from(clientes);
    expect(filas).toEqual([
      expect.objectContaining({ lavaderoId, nombre: "Ana", telefono: "5491123456789" }),
    ]);
  });

  it.each([
    "011 15-2345-6789",
    "11 2345 6789",
    "+54 9 11 2345-6789",
    "54 11 2345 6789",
    "5491123456789",
  ])("reutiliza el cliente existente con el teléfono escrito %j", async (telefono) => {
    const previo = await crearPedidoDeTest(db, lavaderoId, {
      total: 500,
      nombre: "Ana",
      telefono: "5491123456789",
    });
    const nuevo = await crearPedido(db, lavaderoId, { nombre: "Ana", telefono, total: 1000 });

    expect(await db.select().from(clientes)).toHaveLength(1);
    const fila = (await db.select().from(pedidos)).find((p) => p.id === nuevo.id);
    expect(fila?.clienteId).toBe(previo.clienteId);
  });

  it("dos pedidos creados con el mismo teléfono en formatos distintos comparten cliente", async () => {
    await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "11 2345 6789", total: 1000 });
    await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "+54 9 11 2345-6789", total: 1000 });

    expect(await db.select().from(clientes)).toHaveLength(1);
    const filas = await db.select().from(pedidos);
    expect(new Set(filas.map((p) => p.clienteId)).size).toBe(1);
  });

  it("el mismo teléfono en otro lavadero es otro cliente", async () => {
    const ajeno = await crearPedidoDeTest(db, otroId, {
      total: 500,
      nombre: "Ana",
      telefono: "5491123456789",
    });
    const nuevo = await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "11 2345 6789", total: 1000 });

    const fila = (await db.select().from(pedidos)).find((p) => p.id === nuevo.id);
    expect(fila?.clienteId).not.toBe(ajeno.clienteId);
    const cs = await db.select().from(clientes);
    expect(cs).toHaveLength(2);
    expect(cs.find((c) => c.id === fila?.clienteId)?.lavaderoId).toBe(lavaderoId);
  });

  it.each([
    ["ausente", {}],
    ["undefined", { telefono: undefined }],
    ["vacío", { telefono: "" }],
  ])("sin teléfono (%s) se guarda con telefono null", async (_caso, extra) => {
    const nuevo = await crearPedido(db, lavaderoId, { nombre: "Ana", total: 1000, ...extra });

    const fila = (await db.select().from(pedidos)).find((p) => p.id === nuevo.id);
    const cs = await db.select().from(clientes);
    expect(cs.find((c) => c.id === fila?.clienteId)?.telefono).toBeNull();
  });
});

describe("datos inválidos", () => {
  it.each([
    ["teléfono 123", { nombre: "Ana", telefono: "123", total: 1000 }],
    ["teléfono abc", { nombre: "Ana", telefono: "abc", total: 1000 }],
    ["teléfono sin área", { nombre: "Ana", telefono: "15 2345 6789", total: 1000 }],
    ["nombre vacío", { nombre: "", total: 1000 }],
    ["nombre de sólo espacios", { nombre: "   ", total: 1000 }],
    ["total 0", { nombre: "Ana", total: 0 }],
    ["total negativo", { nombre: "Ana", total: -100 }],
    ["total decimal", { nombre: "Ana", total: 10.5 }],
    ["total NaN", { nombre: "Ana", total: NaN }],
    ["total Infinity", { nombre: "Ana", total: Infinity }],
  ])("%s: DATOS_INVALIDOS y no se guarda nada", async (_caso, datos) => {
    await expect(crearPedido(db, lavaderoId, datos)).rejects.toMatchObject({
      codigo: "DATOS_INVALIDOS",
    });
    expect(await db.select().from(pedidos)).toEqual([]);
    expect(await db.select().from(clientes)).toEqual([]);
  });
});
