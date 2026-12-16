import { describe, expect, it } from "vitest";
import { clientes, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { crearPedido } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

describe("crearPedido: tope del total", () => {
  it.each([2147483648, 9999999999])(
    "total %i lanza DATOS_INVALIDOS y no guarda nada",
    async (total) => {
      const db = await crearDbDeTest();
      const { id } = await crearLavadero(db);

      const error = await crearPedido(db, id, {
        nombre: "Ana",
        telefono: "011 15-2345-6789",
        total,
      }).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ErrorDominio);
      expect(error).toMatchObject({ codigo: "DATOS_INVALIDOS" });
      expect(await db.select().from(clientes)).toHaveLength(0);
      expect(await db.select().from(pedidos)).toHaveLength(0);
    },
  );

  it("acepta el máximo 2147483647", async () => {
    const db = await crearDbDeTest();
    const { id } = await crearLavadero(db);

    await crearPedido(db, id, { nombre: "Ana", total: 2147483647 });

    const filas = await db.select().from(pedidos);
    expect(filas.map((p) => p.total)).toEqual([2147483647]);
  });
});
