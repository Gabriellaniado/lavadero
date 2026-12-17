import { expect, it } from "vitest";
import { pedidos } from "@/db/schema";
import { crearPedido } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

it("la columna total acepta el máximo int4, 2147483647", async () => {
  const db = await crearDbDeTest();
  const { id } = await crearLavadero(db);

  await crearPedido(db, id, { nombre: "Ana", total: 2147483647 });

  const filas = await db.select().from(pedidos);
  expect(filas.map((p) => p.total)).toEqual([2147483647]);
});
