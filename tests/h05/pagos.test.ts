import { asc } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { pagos, pedidos } from "@/db/schema";
import { anularPago, registrarPago } from "@/lib/pagos";
import { saldoDePedido } from "@/lib/saldo";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;
let lavaderoId: number;
let otroLavaderoId: number;
let pedidoId: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  ({ id: lavaderoId } = await crearLavadero(db));
  ({ id: otroLavaderoId } = await crearLavadero(db));
  ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
});

const todosLosPagos = () => db.select().from(pagos).orderBy(asc(pagos.id));
const saldo = () => saldoDePedido(db, lavaderoId, pedidoId);

describe("registrarPago", () => {
  it("guarda el pago vigente y baja el saldo", async () => {
    const { id } = await registrarPago(db, lavaderoId, pedidoId, {
      monto: 3000,
      medio: "efectivo",
    });

    expect(await todosLosPagos()).toEqual([
      {
        id,
        lavaderoId,
        pedidoId,
        monto: 3000,
        medio: "efectivo",
        createdAt: expect.any(Date),
        anuladoAt: null,
      },
    ]);
    expect(await saldo()).toBe(5000);
  });

  it("con saldo 5000, registrar 5001 lanza SUPERA_SALDO y no guarda nada", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });
    const antes = await todosLosPagos();

    await expect(
      registrarPago(db, lavaderoId, pedidoId, { monto: 5001, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "SUPERA_SALDO" });

    expect(await todosLosPagos()).toEqual(antes);
  });

  it("los pagos anulados no cuentan contra el saldo", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 8000, anuladoAt: new Date() });

    await registrarPago(db, lavaderoId, pedidoId, { monto: 8000, medio: "efectivo" });

    expect(await saldo()).toBe(0);
  });

  it("de dos pagos simultáneos de 5000 sobre un saldo de 5000 entra uno solo", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });

    const resultados = await Promise.allSettled([
      registrarPago(db, lavaderoId, pedidoId, { monto: 5000, medio: "efectivo" }),
      registrarPago(db, lavaderoId, pedidoId, { monto: 5000, medio: "transferencia" }),
    ]);

    const rechazados = resultados.filter((r) => r.status === "rejected");
    expect(rechazados.map((r) => r.reason)).toMatchObject([{ codigo: "SUPERA_SALDO" }]);
    expect(await todosLosPagos()).toHaveLength(2);
    expect(await saldo()).toBe(0);
  });

  it("pedido cancelado lanza PEDIDO_CANCELADO y no guarda nada", async () => {
    const { id } = await crearPedidoDeTest(db, lavaderoId, { total: 8000, estado: "cancelado" });

    await expect(
      registrarPago(db, lavaderoId, id, { monto: 3000, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "PEDIDO_CANCELADO" });

    expect(await todosLosPagos()).toEqual([]);
  });

  it("pedido de otro lavadero lanza NO_ENCONTRADO y no guarda nada", async () => {
    await expect(
      registrarPago(db, otroLavaderoId, pedidoId, { monto: 3000, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });

    expect(await todosLosPagos()).toEqual([]);
  });
});

describe("anularPago", () => {
  let pagoId: number;

  beforeEach(async () => {
    ({ id: pagoId } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 }));
  });

  it("anula sólo el pago indicado, conserva la fila y el saldo vuelve a subir", async () => {
    const otro = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 2000 });

    await anularPago(db, lavaderoId, pagoId);

    expect(await todosLosPagos()).toMatchObject([
      { id: pagoId, monto: 3000, anuladoAt: expect.any(Date) },
      { id: otro.id, anuladoAt: null },
    ]);
    expect(await saldo()).toBe(6000);
  });

  it("anular el pago de un pedido entregado no le cambia el estado", async () => {
    const entregado = await crearPedidoDeTest(db, lavaderoId, { total: 8000, estado: "entregado" });
    const pago = await crearPagoDeTest(db, lavaderoId, entregado.id, { monto: 8000 });
    const antes = await db.select().from(pedidos).orderBy(asc(pedidos.id));

    await anularPago(db, lavaderoId, pago.id);

    expect(await db.select().from(pedidos).orderBy(asc(pedidos.id))).toEqual(antes);
    expect(await saldoDePedido(db, lavaderoId, entregado.id)).toBe(8000);
  });

  it("de dos anulaciones simultáneas del mismo pago entra una sola", async () => {
    const resultados = await Promise.allSettled([
      anularPago(db, lavaderoId, pagoId),
      anularPago(db, lavaderoId, pagoId),
    ]);

    const rechazados = resultados.filter((r) => r.status === "rejected");
    expect(rechazados.map((r) => r.reason)).toMatchObject([{ codigo: "YA_ANULADO" }]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("pago de otro lavadero, vigente o ya anulado: NO_ENCONTRADO y no escribe", async () => {
    const anulado = await crearPagoDeTest(db, lavaderoId, pedidoId, {
      monto: 1000,
      anuladoAt: new Date(),
    });
    const antes = await todosLosPagos();

    for (const id of [pagoId, anulado.id]) {
      await expect(anularPago(db, otroLavaderoId, id)).rejects.toMatchObject({
        codigo: "NO_ENCONTRADO",
      });
    }

    expect(await todosLosPagos()).toEqual(antes);
  });
});
