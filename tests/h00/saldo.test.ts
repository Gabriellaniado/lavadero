import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { ErrorDominio } from "@/lib/errors";
import { saldoDePedido } from "@/lib/saldo";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

describe("saldoDePedido", () => {
  let db: Db;
  let lavaderoId: number;
  let pedidoId: number;

  beforeEach(async () => {
    db = await crearDbDeTest();
    ({ id: lavaderoId } = await crearLavadero(db));
    ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
  });

  it("sin pagos devuelve el total", async () => {
    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(8000);
  });

  it("resta la suma de los pagos vigentes e ignora los anulados", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 2000 });
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 1000, medio: "transferencia" });
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 1000, anuladoAt: new Date() });

    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(5000);
  });

  it("con todos los pagos anulados devuelve el total", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000, anuladoAt: new Date() });

    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(8000);
  });

  it("pagado por completo devuelve 0", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 8000 });

    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(0);
  });

  it("no cuenta los pagos de otro pedido del mismo lavadero", async () => {
    const otro = await crearPedidoDeTest(db, lavaderoId, { total: 5000 });
    await crearPagoDeTest(db, lavaderoId, otro.id, { monto: 4000 });

    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(8000);
    expect(await saldoDePedido(db, lavaderoId, otro.id)).toBe(1000);
  });

  it("con un lavaderoId ajeno lanza NO_ENCONTRADO", async () => {
    const ajeno = await crearLavadero(db);
    const promesa = saldoDePedido(db, ajeno.id, pedidoId);

    await expect(promesa).rejects.toBeInstanceOf(ErrorDominio);
    await expect(promesa).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
  });

  it("con un pedido inexistente lanza NO_ENCONTRADO", async () => {
    const promesa = saldoDePedido(db, lavaderoId, 999999);

    await expect(promesa).rejects.toBeInstanceOf(ErrorDominio);
    await expect(promesa).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
  });

  it("funciona con la tx de una transacción en lugar de db", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });

    const saldo = await db.transaction((tx) => saldoDePedido(tx, lavaderoId, pedidoId));

    expect(saldo).toBe(5000);
  });
});
