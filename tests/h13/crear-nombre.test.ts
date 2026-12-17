import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, pedidos } from "@/db/schema";
import { crearPedido } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

let db: Db;
let lavaderoId: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  ({ id: lavaderoId } = await crearLavadero(db));
});

describe("largo del nombre", () => {
  it("120 caracteres tras el trim se guardan", async () => {
    const nombre = "a".repeat(120);
    await crearPedido(db, lavaderoId, { nombre: `   ${nombre}   `, total: 1000 });
    expect(await db.select({ nombre: clientes.nombre }).from(clientes)).toEqual([{ nombre }]);
  });

  it.each<[string, string | undefined]>([
    ["sin teléfono", undefined],
    ["con teléfono", "1123456789"],
  ])("121 caracteres %s: DATOS_INVALIDOS sin insertar cliente ni pedido", async (_caso, telefono) => {
    await expect(
      crearPedido(db, lavaderoId, { nombre: "a".repeat(121), telefono, total: 1000 }),
    ).rejects.toMatchObject({ codigo: "DATOS_INVALIDOS" });
    expect(await db.select().from(clientes)).toEqual([]);
    expect(await db.select().from(pedidos)).toEqual([]);
  });
});
