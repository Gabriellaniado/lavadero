import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import type { Medio } from "@/db/schema";
import { cajaDelDia } from "@/lib/caja";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

const FECHA = "2026-12-16";
const MEDIODIA = new Date("2026-12-16T12:00:00-03:00");
const CERO = { efectivo: 0, transferencia: 0, mercado_pago: 0, tarjeta: 0 };

describe("cajaDelDia", () => {
  let db: Db;
  let lavaderoId: number;
  let pedidoId: number;

  const pagar = (
    monto: number,
    medio: Medio = "efectivo",
    createdAt: Date = MEDIODIA,
    anuladoAt: Date | null = null,
  ) => crearPagoDeTest(db, lavaderoId, pedidoId, { monto, medio, createdAt, anuladoAt });

  beforeEach(async () => {
    db = await crearDbDeTest();
    ({ id: lavaderoId } = await crearLavadero(db));
    ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 100000 }));
  });

  it("suma por medio los pagos vigentes del día, incluso de pedidos cancelados", async () => {
    const otro = await crearPedidoDeTest(db, lavaderoId, { total: 5000, estado: "cancelado" });
    await pagar(3000);
    await pagar(5000, "mercado_pago");
    await pagar(7000, "tarjeta", MEDIODIA, new Date());
    await crearPagoDeTest(db, lavaderoId, otro.id, { monto: 2000, createdAt: MEDIODIA });

    const caja = await cajaDelDia(db, lavaderoId, FECHA);
    expect(caja.porMedio).toEqual({ ...CERO, efectivo: 5000, mercado_pago: 5000 });
    expect(caja.cobrado).toBe(10000);
  });

  it.each([
    ["2026-12-16T02:59:59.999Z", false],
    ["2026-12-16T03:00:00.000Z", true],
    ["2026-12-17T02:59:59.999Z", true],
    ["2026-12-17T03:00:00.000Z", false],
  ])("día en hora argentina: un pago de %s suma: %s", async (instante, suma) => {
    await pagar(4000, "efectivo", new Date(instante));
    expect((await cajaDelDia(db, lavaderoId, FECHA)).cobrado).toBe(suma ? 4000 : 0);
  });

  it("porCobrar resta los pagos vigentes de cualquier fecha y cuenta cada total una vez", async () => {
    await pagar(10000, "efectivo", new Date("2025-01-10T12:00:00-03:00"));
    await pagar(20000, "tarjeta", new Date("2027-06-10T12:00:00-03:00"));
    await pagar(5000, "transferencia");
    await pagar(9000, "efectivo", MEDIODIA, new Date());

    expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(65000);
    expect((await cajaDelDia(db, lavaderoId, "2020-01-01")).porCobrar).toBe(65000);
  });

  it("porCobrar incluye recibidos, listos y entregados, y excluye cancelados", async () => {
    for (const estado of ["listo", "entregado", "cancelado"] as const) {
      await crearPedidoDeTest(db, lavaderoId, { total: 7000, estado });
    }
    expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(114000);
  });

  it("pagos y pedidos de otro lavadero no cuentan, y sin nada da todo en 0", async () => {
    const otro = await crearLavadero(db);
    expect(await cajaDelDia(db, otro.id, FECHA)).toEqual({ porMedio: CERO, cobrado: 0, porCobrar: 0 });

    const ajeno = await crearPedidoDeTest(db, otro.id, { total: 50000 });
    await crearPagoDeTest(db, otro.id, ajeno.id, { monto: 9000, createdAt: MEDIODIA });
    await pagar(3000);

    expect(await cajaDelDia(db, lavaderoId, FECHA)).toEqual({
      porMedio: { ...CERO, efectivo: 3000 },
      cobrado: 3000,
      porCobrar: 97000,
    });
  });
});
