import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, type Medio, pagos, pedidos } from "@/db/schema";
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

  it("crea el pedido y un pago vigente por la seña", async () => {
    const { id } = await crear({ monto: 3000, medio: "tarjeta" });
    expect(await db.select().from(pagos)).toEqual([
      expect.objectContaining({ lavaderoId, pedidoId: id, monto: 3000, medio: "tarjeta", anuladoAt: null }),
    ]);
    expect(await saldoDePedido(db, lavaderoId, id)).toBe(5000);
  });

  it("seña mayor al total: SUPERA_SALDO y no queda nada, ni el cliente", async () => {
    await expect(crear({ monto: 8001, medio: "efectivo" })).rejects.toMatchObject({
      codigo: "SUPERA_SALDO",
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
});
