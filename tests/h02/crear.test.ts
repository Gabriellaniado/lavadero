import { beforeEach, expect, it } from "vitest";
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

it("numera 1, 2 por lavadero, en estado recibido, y otro lavadero arranca en 1", async () => {
  const a = await crearPedido(db, lavaderoId, { nombre: "Ana", total: 1000 });
  const b = await crearPedido(db, lavaderoId, { nombre: "Beto", total: 2000 });
  const c = await crearPedido(db, otroId, { nombre: "Caro", total: 500 });

  expect([a.numero, b.numero, c.numero]).toEqual([1, 2, 1]);
  const filas = await db.select().from(pedidos);
  expect(filas.map((p) => p.estado)).toEqual(["recibido", "recibido", "recibido"]);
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

it("reutiliza el cliente con el mismo teléfono normalizado y nombre", async () => {
  const previo = await crearPedidoDeTest(db, lavaderoId, {
    total: 500,
    nombre: "Ana",
    telefono: "5491123456789",
  });
  const nuevo = await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "011 15-2345-6789", total: 1000 });

  expect(await db.select().from(clientes)).toHaveLength(1);
  const fila = (await db.select().from(pedidos)).find((p) => p.id === nuevo.id);
  expect(fila?.clienteId).toBe(previo.clienteId);
});

it("el mismo teléfono y nombre en otro lavadero es otro cliente", async () => {
  const ajeno = await crearPedidoDeTest(db, otroId, {
    total: 500,
    nombre: "Ana",
    telefono: "5491123456789",
  });
  const nuevo = await crearPedido(db, lavaderoId, { nombre: "Ana", telefono: "11 2345 6789", total: 1000 });

  const fila = (await db.select().from(pedidos)).find((p) => p.id === nuevo.id);
  const cs = await db.select().from(clientes);
  expect(cs).toHaveLength(2);
  expect(fila?.clienteId).not.toBe(ajeno.clienteId);
  expect(cs.find((c) => c.id === fila?.clienteId)?.lavaderoId).toBe(lavaderoId);
});
