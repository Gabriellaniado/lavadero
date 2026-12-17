import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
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

  it("resta sólo los pagos vigentes de ese pedido, también dentro de una tx", async () => {
    const otro = await crearPedidoDeTest(db, lavaderoId, { total: 5000 });
    expect(await saldoDePedido(db, lavaderoId, pedidoId)).toBe(8000);

    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 2000 });
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 1000, medio: "transferencia" });
    await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 1000, anuladoAt: new Date() });
    await crearPagoDeTest(db, lavaderoId, otro.id, { monto: 4000 });

    expect(await db.transaction((tx) => saldoDePedido(tx, lavaderoId, pedidoId))).toBe(5000);
  });

  it("con un lavaderoId ajeno lanza NO_ENCONTRADO", async () => {
    const ajeno = await crearLavadero(db);
    await expect(saldoDePedido(db, ajeno.id, pedidoId)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });
  });
});
