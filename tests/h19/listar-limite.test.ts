import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;
let lav: number;

// Sólo lecturas: los tests comparten la base.
beforeAll(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
  for (let numero = 1; numero <= 8; numero++) {
    const p = await crearPedidoDeTest(db, lav, {
      numero,
      nombre: numero % 2 ? "Ana" : "Beto",
      estado: "entregado",
      total: 3000,
    });
    // Varios pagos por pedido: el límite tiene que contar pedidos, no filas del join.
    await crearPagoDeTest(db, lav, p.id, { monto: 500 });
    await crearPagoDeTest(db, lav, p.id, { monto: 500 });
    await crearPagoDeTest(db, lav, p.id, { monto: 500, anuladoAt: new Date() });
  }
});

describe("listarPedidos con limite", () => {
  it("cuenta pedidos y no filas del join, con el saldo completo", async () => {
    const res = await listarPedidos(db, lav, { estado: "entregado", limite: 3 });
    expect(res.map((p) => [p.numero, p.saldo])).toEqual([
      [8, 2000],
      [7, 2000],
      [6, 2000],
    ]);
  });

  it("se combina con la búsqueda", async () => {
    const res = await listarPedidos(db, lav, { estado: "entregado", texto: "ana", limite: 3 });
    expect(res.map((p) => p.numero)).toEqual([7, 5, 3]);
  });
});
