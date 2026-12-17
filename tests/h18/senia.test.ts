import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, type Medio, pagos, pedidos } from "@/db/schema";
import { cajaDelDia } from "@/lib/caja";
import { crearPedido } from "@/lib/pedidos/crear";
import { saldoDePedido } from "@/lib/saldo";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

describe("crearPedido con seña", () => {
  let db: Db;
  let lavaderoId: number;
  const base = { nombre: "Ana", telefono: "011 15-2345-6789", total: 8000 };

  beforeEach(async () => {
    db = await crearDbDeTest();
    lavaderoId = (await crearLavadero(db)).id;
  });

  const crear = (senia?: { monto: number; medio: Medio }) =>
    crearPedido(db, lavaderoId, { ...base, senia });
  const nadaGuardado = async () => {
    expect(await db.select().from(clientes)).toHaveLength(0);
    expect(await db.select().from(pedidos)).toHaveLength(0);
    expect(await db.select().from(pagos)).toHaveLength(0);
  };

  it("sin seña guarda el pedido sin pagos", async () => {
    await crear();
    expect(await db.select().from(pedidos)).toHaveLength(1);
    expect(await db.select().from(pagos)).toHaveLength(0);
  });

  it.each<Medio>(["efectivo", "transferencia", "tarjeta"])(
    "con seña en %s crea el pedido y un pago vigente por ese monto",
    async (medio) => {
      const { id } = await crear({ monto: 3000, medio });
      expect(await db.select().from(pagos)).toEqual([
        expect.objectContaining({ lavaderoId, pedidoId: id, monto: 3000, medio, anuladoAt: null }),
      ]);
      expect(await saldoDePedido(db, lavaderoId, id)).toBe(5000);
    },
  );

  it("seña igual al total deja el pedido pagado", async () => {
    const { id } = await crear({ monto: 8000, medio: "efectivo" });
    expect(await saldoDePedido(db, lavaderoId, id)).toBe(0);
  });

  it("seña mayor al total: SUPERA_SALDO y no queda nada, ni el cliente", async () => {
    await expect(crear({ monto: 8001, medio: "efectivo" })).rejects.toMatchObject({
      codigo: "SUPERA_SALDO",
    });
    await nadaGuardado();
  });

  it.each([0, -1, 1.5, NaN])("seña de %s: DATOS_INVALIDOS y no queda nada", async (monto) => {
    await expect(crear({ monto, medio: "efectivo" })).rejects.toMatchObject({
      codigo: "DATOS_INVALIDOS",
    });
    await nadaGuardado();
  });

  it.each([undefined, "", "cheque"])("seña con medio %j: DATOS_INVALIDOS y no queda nada", async (medio) => {
    await expect(crear({ monto: 1000, medio: medio as Medio })).rejects.toMatchObject({
      codigo: "DATOS_INVALIDOS",
    });
    await nadaGuardado();
  });

  it("si falla el insert del pago no queda ni el pedido ni el cliente", async () => {
    // Falla provocada en la base: sólo pasa si pedido y pago van en la misma transacción.
    await db.execute(sql`ALTER TABLE pagos ADD CONSTRAINT falla_de_test CHECK (monto <> 4242)`);

    await expect(crear({ monto: 4242, medio: "efectivo" })).rejects.toThrow();
    await nadaGuardado();
    expect((await crear()).numero).toBe(1);
  });

  it("la seña entra en la caja del día por su medio", async () => {
    await crear({ monto: 3000, medio: "tarjeta" });
    await db.update(pagos).set({ createdAt: new Date("2026-12-16T12:00:00-03:00") });
    const caja = await cajaDelDia(db, lavaderoId, "2026-12-16");
    expect(caja.porMedio.tarjeta).toBe(3000);
    expect(caja.cobrado).toBe(3000);
  });
});
