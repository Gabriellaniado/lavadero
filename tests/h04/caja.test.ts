import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import type { Medio } from "@/db/schema";
import { cajaDelDia } from "@/lib/caja";
import { ErrorDominio } from "@/lib/errors";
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

  describe("cobrado y porMedio", () => {
    it("sin pagos da todos los medios en 0 y cobrado 0", async () => {
      const caja = await cajaDelDia(db, lavaderoId, FECHA);
      expect(caja.porMedio).toEqual(CERO);
      expect(caja.cobrado).toBe(0);
    });

    it("suma los pagos del día por medio", async () => {
      await pagar(3000);
      await pagar(2000);
      await pagar(5000, "mercado_pago");

      const caja = await cajaDelDia(db, lavaderoId, FECHA);
      expect(caja.porMedio).toEqual({ ...CERO, efectivo: 5000, mercado_pago: 5000 });
      expect(caja.cobrado).toBe(10000);
    });

    it.each(["efectivo", "transferencia", "mercado_pago", "tarjeta"] as const)(
      "un pago en %s suma sólo en ese medio",
      async (medio) => {
        await pagar(1500, medio);
        const caja = await cajaDelDia(db, lavaderoId, FECHA);
        expect(caja.porMedio).toEqual({ ...CERO, [medio]: 1500 });
        expect(caja.cobrado).toBe(1500);
      },
    );

    it("suma pagos de distintos pedidos, incluso cancelados", async () => {
      const otro = await crearPedidoDeTest(db, lavaderoId, { total: 5000, estado: "cancelado" });
      await pagar(3000);
      await crearPagoDeTest(db, lavaderoId, otro.id, { monto: 2000, createdAt: MEDIODIA });
      expect((await cajaDelDia(db, lavaderoId, FECHA)).cobrado).toBe(5000);
    });

    it("un pago anulado no suma", async () => {
      await pagar(3000);
      await pagar(7000, "tarjeta", MEDIODIA, new Date());

      const caja = await cajaDelDia(db, lavaderoId, FECHA);
      expect(caja.porMedio).toEqual({ ...CERO, efectivo: 3000 });
      expect(caja.cobrado).toBe(3000);
    });
  });

  describe("límites del día en hora argentina", () => {
    it.each([
      [FECHA, "2026-12-17T02:30:00Z", true],
      [FECHA, "2026-12-16T02:30:00Z", false],
      [FECHA, "2026-12-16T02:59:59.999Z", false],
      [FECHA, "2026-12-16T03:00:00.000Z", true],
      [FECHA, "2026-12-17T02:59:59.999Z", true],
      [FECHA, "2026-12-17T03:00:00.000Z", false],
      ["2026-12-31", "2027-01-01T02:59:59.999Z", true],
      ["2026-12-31", "2027-01-01T03:00:00.000Z", false],
      ["2026-02-28", "2026-03-01T02:59:59.999Z", true],
      ["2026-02-28", "2026-03-01T03:00:00.000Z", false],
      ["2028-02-29", "2028-02-29T03:00:00.000Z", true],
      ["2028-02-29", "2028-03-01T03:00:00.000Z", false],
    ])("fecha %s, pago de %s, suma: %s", async (fecha, instante, suma) => {
      await pagar(4000, "efectivo", new Date(instante));
      const caja = await cajaDelDia(db, lavaderoId, fecha);
      expect(caja.cobrado).toBe(suma ? 4000 : 0);
      expect(caja.porMedio.efectivo).toBe(suma ? 4000 : 0);
    });
  });

  describe("porCobrar", () => {
    it("sin pedidos es 0", async () => {
      const vacio = await crearLavadero(db);
      expect((await cajaDelDia(db, vacio.id, FECHA)).porCobrar).toBe(0);
    });

    it("sin pagos es la suma de los totales", async () => {
      await crearPedidoDeTest(db, lavaderoId, { total: 5000 });
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(105000);
    });

    it.each(["recibido", "listo", "entregado"] as const)(
      "incluye pedidos en estado %s",
      async (estado) => {
        await crearPedidoDeTest(db, lavaderoId, { total: 7000, estado });
        expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(107000);
      },
    );

    it("excluye pedidos cancelados", async () => {
      await crearPedidoDeTest(db, lavaderoId, { total: 7000, estado: "cancelado" });
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(100000);
    });

    it("un pedido con varios pagos cuenta su total una sola vez", async () => {
      await pagar(10000);
      await pagar(20000, "tarjeta");
      await pagar(5000, "transferencia");
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(65000);
    });

    it("resta pagos vigentes de cualquier fecha, anteriores y posteriores", async () => {
      await pagar(10000, "efectivo", new Date("2025-01-10T12:00:00-03:00"));
      await pagar(20000, "efectivo", new Date("2027-06-10T12:00:00-03:00"));
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(70000);
    });

    it("no resta pagos anulados", async () => {
      await pagar(10000, "efectivo", MEDIODIA, new Date());
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(100000);
    });

    it("no depende de la fecha consultada", async () => {
      await pagar(30000);
      expect((await cajaDelDia(db, lavaderoId, "2020-01-01")).porCobrar).toBe(70000);
      expect((await cajaDelDia(db, lavaderoId, "2030-01-01")).porCobrar).toBe(70000);
    });

    it("un pedido pagado por completo aporta 0", async () => {
      await pagar(100000);
      expect((await cajaDelDia(db, lavaderoId, FECHA)).porCobrar).toBe(0);
    });
  });

  describe("aislamiento", () => {
    it("pagos y pedidos de otro lavadero no cuentan", async () => {
      const otro = await crearLavadero(db);
      const ajeno = await crearPedidoDeTest(db, otro.id, { total: 50000 });
      await crearPagoDeTest(db, otro.id, ajeno.id, { monto: 9000, createdAt: MEDIODIA });
      await pagar(3000);

      expect(await cajaDelDia(db, lavaderoId, FECHA)).toEqual({
        porMedio: { ...CERO, efectivo: 3000 },
        cobrado: 3000,
        porCobrar: 97000,
      });
      expect(await cajaDelDia(db, otro.id, FECHA)).toEqual({
        porMedio: { ...CERO, efectivo: 9000 },
        cobrado: 9000,
        porCobrar: 41000,
      });
    });
  });

  describe("fecha inválida", () => {
    it.each([
      "hoy",
      "2026-02-30",
      "2026-02-29",
      "2026-04-31",
      "2026-13-01",
      "2026-00-10",
      "2026-12-00",
      "",
      "16/12/2026",
      "2026-12-16T00:00",
      "2026-1-5",
    ])("%j lanza DATOS_INVALIDOS", async (fecha) => {
      const promesa = cajaDelDia(db, lavaderoId, fecha);
      await expect(promesa).rejects.toBeInstanceOf(ErrorDominio);
      await expect(promesa).rejects.toMatchObject({ codigo: "DATOS_INVALIDOS" });
    });
  });
});
