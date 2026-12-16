import { asc, eq } from "drizzle-orm";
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

beforeEach(async () => {
  db = await crearDbDeTest();
  ({ id: lavaderoId } = await crearLavadero(db));
  ({ id: otroLavaderoId } = await crearLavadero(db));
});

const todosLosPagos = () => db.select().from(pagos).orderBy(asc(pagos.id));
const todosLosPedidos = () => db.select().from(pedidos).orderBy(asc(pedidos.id));
const saldo = (pedidoId: number) => saldoDePedido(db, lavaderoId, pedidoId);

describe("registrarPago", () => {
  let pedidoId: number;

  beforeEach(async () => {
    ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
  });

  it("registra 3000 en efectivo sobre un pedido de 8000 y el saldo queda en 5000", async () => {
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
    expect(await saldo(pedidoId)).toBe(5000);
  });

  it("registrar después 5000 deja el saldo en 0", async () => {
    await registrarPago(db, lavaderoId, pedidoId, { monto: 3000, medio: "efectivo" });
    await registrarPago(db, lavaderoId, pedidoId, { monto: 5000, medio: "efectivo" });

    expect(await todosLosPagos()).toHaveLength(2);
    expect(await saldo(pedidoId)).toBe(0);
  });

  it.each(["efectivo", "transferencia", "mercado_pago", "tarjeta"] as const)(
    "guarda el medio %s",
    async (medio) => {
      const { id } = await registrarPago(db, lavaderoId, pedidoId, { monto: 1000, medio });

      expect(await todosLosPagos()).toMatchObject([{ id, medio }]);
    },
  );

  it.each(["listo", "entregado"] as const)(
    "permite registrar un pago en un pedido %s con saldo",
    async (estado) => {
      const pedido = await crearPedidoDeTest(db, lavaderoId, { total: 4000, estado });

      await registrarPago(db, lavaderoId, pedido.id, { monto: 4000, medio: "efectivo" });

      expect(await saldo(pedido.id)).toBe(0);
    },
  );

  it("con saldo 5000, registrar 5001 lanza SUPERA_SALDO y no guarda nada", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });
    const antes = await todosLosPagos();

    await expect(
      registrarPago(db, lavaderoId, pedidoId, { monto: 5001, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "SUPERA_SALDO" });

    expect(await todosLosPagos()).toEqual(antes);
    expect(await saldo(pedidoId)).toBe(5000);
  });

  it("con saldo 0 cualquier pago lanza SUPERA_SALDO y no guarda nada", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 8000 });
    const antes = await todosLosPagos();

    await expect(
      registrarPago(db, lavaderoId, pedidoId, { monto: 1, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "SUPERA_SALDO" });

    expect(await todosLosPagos()).toEqual(antes);
  });

  it("los pagos anulados no cuentan contra el saldo", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 8000, anuladoAt: new Date() });

    await registrarPago(db, lavaderoId, pedidoId, { monto: 8000, medio: "efectivo" });

    expect(await todosLosPagos()).toHaveLength(2);
    expect(await saldo(pedidoId)).toBe(0);
  });

  it("de dos pagos simultáneos de 5000 sobre un saldo de 5000 entra uno solo", async () => {
    const previo = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });

    const resultados = await Promise.allSettled([
      registrarPago(db, lavaderoId, pedidoId, { monto: 5000, medio: "efectivo" }),
      registrarPago(db, lavaderoId, pedidoId, { monto: 5000, medio: "transferencia" }),
    ]);

    const cumplidos = resultados.filter((r) => r.status === "fulfilled");
    const rechazados = resultados.filter((r) => r.status === "rejected");
    expect(rechazados.map((r) => r.reason)).toMatchObject([{ codigo: "SUPERA_SALDO" }]);
    expect(cumplidos).toHaveLength(1);

    const nuevos = (await todosLosPagos()).filter((p) => p.id !== previo.id);
    expect(nuevos).toHaveLength(1);
    expect(nuevos[0]).toMatchObject({
      id: cumplidos[0].value.id,
      monto: 5000,
      pedidoId,
      anuladoAt: null,
    });
    expect(await saldo(pedidoId)).toBe(0);
  });

  it.each([0, -1, -3000, 2.5, 0.5, NaN, Infinity])(
    "monto %s lanza DATOS_INVALIDOS y no guarda nada",
    async (monto) => {
      await expect(
        registrarPago(db, lavaderoId, pedidoId, { monto, medio: "efectivo" }),
      ).rejects.toMatchObject({ codigo: "DATOS_INVALIDOS" });

      expect(await todosLosPagos()).toEqual([]);
      expect(await saldo(pedidoId)).toBe(8000);
    },
  );

  it("pedido cancelado lanza PEDIDO_CANCELADO y no guarda nada", async () => {
    const cancelado = await crearPedidoDeTest(db, lavaderoId, {
      total: 8000,
      estado: "cancelado",
    });
    const pedidosAntes = await todosLosPedidos();

    await expect(
      registrarPago(db, lavaderoId, cancelado.id, { monto: 3000, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "PEDIDO_CANCELADO" });

    expect(await todosLosPagos()).toEqual([]);
    expect(await todosLosPedidos()).toEqual(pedidosAntes);
  });

  it("pedido de otro lavadero lanza NO_ENCONTRADO y no guarda nada", async () => {
    const ajeno = await crearPedidoDeTest(db, otroLavaderoId, { total: 8000 });

    await expect(
      registrarPago(db, lavaderoId, ajeno.id, { monto: 3000, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });

    expect(await todosLosPagos()).toEqual([]);
  });

  it("pedido inexistente lanza NO_ENCONTRADO y no guarda nada", async () => {
    await expect(
      registrarPago(db, lavaderoId, 999999, { monto: 3000, medio: "efectivo" }),
    ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });

    expect(await todosLosPagos()).toEqual([]);
  });

  describe("precedencia de errores", () => {
    it("monto inválido sobre pedido de otro lavadero: NO_ENCONTRADO", async () => {
      const ajeno = await crearPedidoDeTest(db, otroLavaderoId, { total: 8000 });

      await expect(
        registrarPago(db, lavaderoId, ajeno.id, { monto: 0, medio: "efectivo" }),
      ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });

      expect(await todosLosPagos()).toEqual([]);
    });

    it("monto inválido sobre pedido inexistente: NO_ENCONTRADO", async () => {
      await expect(
        registrarPago(db, lavaderoId, 999999, { monto: 2.5, medio: "efectivo" }),
      ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });

      expect(await todosLosPagos()).toEqual([]);
    });

    it("monto inválido sobre pedido cancelado: DATOS_INVALIDOS", async () => {
      const cancelado = await crearPedidoDeTest(db, lavaderoId, {
        total: 8000,
        estado: "cancelado",
      });

      await expect(
        registrarPago(db, lavaderoId, cancelado.id, { monto: -1, medio: "efectivo" }),
      ).rejects.toMatchObject({ codigo: "DATOS_INVALIDOS" });

      expect(await todosLosPagos()).toEqual([]);
    });

    it("cancelado y monto que supera el saldo: PEDIDO_CANCELADO", async () => {
      const cancelado = await crearPedidoDeTest(db, lavaderoId, {
        total: 8000,
        estado: "cancelado",
      });

      await expect(
        registrarPago(db, lavaderoId, cancelado.id, { monto: 8001, medio: "efectivo" }),
      ).rejects.toMatchObject({ codigo: "PEDIDO_CANCELADO" });

      expect(await todosLosPagos()).toEqual([]);
    });
  });
});

describe("anularPago", () => {
  let pedidoId: number;
  let pagoId: number;

  beforeEach(async () => {
    ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
    ({ id: pagoId } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 }));
  });

  it("conserva la fila con anuladoAt cargado y el saldo vuelve a subir", async () => {
    const [antes] = await todosLosPagos();
    expect(await saldo(pedidoId)).toBe(5000);

    await anularPago(db, lavaderoId, pagoId);

    expect(await todosLosPagos()).toEqual([{ ...antes, anuladoAt: expect.any(Date) }]);
    expect(await saldo(pedidoId)).toBe(8000);
  });

  it("anula sólo el pago indicado", async () => {
    const otro = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 2000 });

    await anularPago(db, lavaderoId, pagoId);

    expect(await todosLosPagos()).toMatchObject([
      { id: pagoId, anuladoAt: expect.any(Date) },
      { id: otro.id, anuladoAt: null },
    ]);
    expect(await saldo(pedidoId)).toBe(6000);
  });

  it("anular otra vez lanza YA_ANULADO y no cambia anuladoAt", async () => {
    await anularPago(db, lavaderoId, pagoId);
    const antes = await todosLosPagos();

    await expect(anularPago(db, lavaderoId, pagoId)).rejects.toMatchObject({
      codigo: "YA_ANULADO",
    });

    expect(await todosLosPagos()).toEqual(antes);
  });

  it("de dos anulaciones simultáneas del mismo pago entra una sola", async () => {
    const resultados = await Promise.allSettled([
      anularPago(db, lavaderoId, pagoId),
      anularPago(db, lavaderoId, pagoId),
    ]);

    const rechazados = resultados.filter((r) => r.status === "rejected");
    expect(rechazados.map((r) => r.reason)).toMatchObject([{ codigo: "YA_ANULADO" }]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await todosLosPagos()).toMatchObject([{ id: pagoId, anuladoAt: expect.any(Date) }]);
  });

  it("un pago de un pedido entregado se puede anular: sigue entregado y queda con saldo", async () => {
    const entregado = await crearPedidoDeTest(db, lavaderoId, {
      total: 8000,
      estado: "entregado",
    });
    const pago = await crearPagoDeTest(db, lavaderoId, entregado.id, { monto: 8000 });
    const pedidosAntes = await todosLosPedidos();

    await anularPago(db, lavaderoId, pago.id);

    expect(await todosLosPedidos()).toEqual(pedidosAntes);
    const [fila] = await db.select().from(pedidos).where(eq(pedidos.id, entregado.id));
    expect(fila.estado).toBe("entregado");
    expect(await saldo(entregado.id)).toBe(8000);
  });

  it("pago de otro lavadero lanza NO_ENCONTRADO y no lo anula", async () => {
    const antes = await todosLosPagos();

    await expect(anularPago(db, otroLavaderoId, pagoId)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });

    expect(await todosLosPagos()).toEqual(antes);
  });

  it("pago ya anulado de otro lavadero: NO_ENCONTRADO antes que YA_ANULADO", async () => {
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 1000, anuladoAt: new Date() });
    const antes = await todosLosPagos();
    const anulado = antes.find((p) => p.anuladoAt !== null)!;

    await expect(anularPago(db, otroLavaderoId, anulado.id)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });

    expect(await todosLosPagos()).toEqual(antes);
  });

  it("pago inexistente lanza NO_ENCONTRADO y no escribe nada", async () => {
    const antes = await todosLosPagos();

    await expect(anularPago(db, lavaderoId, 999999)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });

    expect(await todosLosPagos()).toEqual(antes);
  });
});
