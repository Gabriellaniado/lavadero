import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, lavaderos, pedidos } from "@/db/schema";
import {
  crearDbDeTest,
  crearLavadero,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

describe("constraints", () => {
  let db: Db;

  beforeEach(async () => {
    db = await crearDbDeTest();
  });

  it("el usuario de lavadero es único", async () => {
    await crearLavadero(db, { usuario: "repetido" });
    await expect(crearLavadero(db, { usuario: "repetido" })).rejects.toThrow();
    expect(await db.select().from(lavaderos)).toHaveLength(1);
  });

  it("el número de pedido es único por lavadero, no global", async () => {
    const a = await crearLavadero(db);
    const b = await crearLavadero(db);
    await crearPedidoDeTest(db, a.id, { total: 1000, numero: 7 });
    await expect(crearPedidoDeTest(db, a.id, { total: 2000, numero: 7 })).rejects.toThrow();
    await crearPedidoDeTest(db, b.id, { total: 1000, numero: 7 });
    expect(await db.select().from(pedidos)).toHaveLength(2);
  });

  it("el teléfono no es único, ni en el mismo lavadero ni siendo null", async () => {
    const { id: lavaderoId } = await crearLavadero(db);
    await db.insert(clientes).values(
      ["5491122334455", "5491122334455", null, null].map((telefono) => ({
        lavaderoId,
        nombre: "Ana",
        telefono,
      })),
    );
    expect(await db.select().from(clientes)).toHaveLength(4);
  });
});
