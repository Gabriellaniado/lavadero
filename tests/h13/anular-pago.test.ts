import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { pagos } from "@/db/schema";
import { anularPago } from "@/lib/pagos";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "../helpers/db";

let db: Db;
let lavaderoId: number;
let pedidoId: number;
let otroPedidoId: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  ({ id: lavaderoId } = await crearLavadero(db));
  ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
  ({ id: otroPedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 5000 }));
});

const anuladoAt = async (id: number) =>
  (await db.select().from(pagos).where(eq(pagos.id, id)))[0].anuladoAt;

describe("anularPago con pedidoId", () => {
  it("pedido equivocado del mismo lavadero: NO_ENCONTRADO y el pago sigue vigente", async () => {
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });
    await expect(
      anularPago(db, lavaderoId, id, { pedidoId: otroPedidoId }),
    ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
    expect(await anuladoAt(id)).toBeNull();
  });

  it("pedido equivocado y pago ya anulado: NO_ENCONTRADO antes que YA_ANULADO", async () => {
    const fecha = new Date("2026-01-10T12:00:00Z");
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000, anuladoAt: fecha });
    await expect(
      anularPago(db, lavaderoId, id, { pedidoId: otroPedidoId }),
    ).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
    expect(await anuladoAt(id)).toEqual(fecha);
  });

  it("pedido correcto: anula", async () => {
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });
    await anularPago(db, lavaderoId, id, { pedidoId });
    expect(await anuladoAt(id)).toBeInstanceOf(Date);
  });
});
