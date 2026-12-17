import { beforeAll, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPedidoDeTest,
} from "../helpers/db";

let db: Db;
let lav: number;

// Sólo lecturas: los tests comparten la base.
beforeAll(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
  const filas: [number, string, string | null][] = [
    [9, "Ana", null],
    [20, "Lavado 9 de julio", null],
    [30, "Beto", "5491166667789"],
    [1234, "Ana", null],
    [1300, "Beto", "5491155551234"],
    [1400, "Caro", "5491112340000"],
  ];
  for (const [numero, nombre, telefono] of filas) {
    await crearPedidoDeTest(db, lav, { numero, nombre, telefono, total: 1000 });
  }
});

const numeros = async (texto: string) =>
  (await listarPedidos(db, lav, { texto })).map((p) => p.numero);

it("menos de 4 dígitos: primero el número exacto, después nombres, nunca teléfonos", async () => {
  expect(await numeros("9")).toEqual([9, 20]);
  expect(await numeros("#9")).toEqual([9]);
  expect(await numeros("789")).toEqual([]);
});

it.each(["1234", "#1234"])("%s: primero el #1234 y después los teléfonos, por número descendente", async (texto) => {
  expect(await numeros(texto)).toEqual([1234, 1400, 1300]);
});

it("con límite, el pedido del número no queda afuera", async () => {
  const res = await listarPedidos(db, lav, { texto: "1234", estado: "recibido", limite: 2 });
  expect(res.map((p) => p.numero)).toEqual([1234, 1400]);
});
