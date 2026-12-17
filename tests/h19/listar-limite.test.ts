import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/client";
import { contarPedidosPorEstado, listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;
let lav: number;

const rango = (desde: number, hasta: number) =>
  Array.from({ length: desde - hasta + 1 }, (_, i) => desde - i);

beforeEach(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
  for (let numero = 1; numero <= 25; numero++) {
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

const numeros = async (filtro: Parameters<typeof listarPedidos>[2]) =>
  (await listarPedidos(db, lav, filtro)).map((p) => p.numero);

describe("listarPedidos con limite", () => {
  it.each([
    [10, rango(25, 16)],
    [11, rango(25, 15)],
    [21, rango(25, 5)],
    [100, rango(25, 1)],
  ])("limite %i trae los de mayor número", async (limite, esperados) => {
    expect(await numeros({ estado: "entregado", limite })).toEqual(esperados);
  });

  it("sin limite trae todos", async () => {
    expect(await numeros({ estado: "entregado" })).toEqual(rango(25, 1));
  });

  it("se combina con la búsqueda", async () => {
    expect(await numeros({ estado: "entregado", texto: "ana", limite: 10 })).toEqual([
      25, 23, 21, 19, 17, 15, 13, 11, 9, 7,
    ]);
  });

  it("el saldo de cada pedido sigue contando todos sus pagos vigentes", async () => {
    const res = await listarPedidos(db, lav, { estado: "entregado", limite: 10 });
    expect(res.map((p) => p.saldo)).toEqual(Array(10).fill(2000));
  });

  it("el límite va en la query, no se recorta después de traer todo", async () => {
    const client = (db as unknown as { $client: { query: (...a: unknown[]) => Promise<unknown> } }).$client;
    const espia = vi.spyOn(client, "query");
    await listarPedidos(db, lav, { estado: "entregado", limite: 10 });
    expect(espia).toHaveBeenCalledOnce();
    const [consulta, parametros] = espia.mock.calls[0] as [string, unknown[]];
    expect(consulta).toMatch(/\blimit\b/i);
    expect(parametros).toContain(10);
  });

  it("los conteos siguen siendo del total", async () => {
    await listarPedidos(db, lav, { estado: "entregado", limite: 10 });
    expect((await contarPedidosPorEstado(db, lav)).entregado).toBe(25);
  });
});
