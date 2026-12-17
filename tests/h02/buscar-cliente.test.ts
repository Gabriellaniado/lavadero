import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { clientes } from "@/db/schema";
import { listarPedidos } from "@/lib/pedidos/buscar";
import { crearPedido } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero } from "../helpers/db";

describe("crearPedido: reutilización del cliente por teléfono y nombre", () => {
  let db: Db;
  let lavaderoId: number;

  beforeEach(async () => {
    db = await crearDbDeTest();
    lavaderoId = (await crearLavadero(db)).id;
  });

  it("con el teléfono compartido, cada nombre vuelve a su propio cliente", async () => {
    for (const [nombre, telefono] of [
      ["Ana", "11 2345 6789"],
      ["Juan", "11 2345 6789"],
      ["  aNa ", "+54 9 11 2345-6789"],
    ]) {
      await crearPedido(db, lavaderoId, { nombre, telefono, total: 1000 });
    }

    expect(await db.select().from(clientes)).toHaveLength(2);
    const lista = await listarPedidos(db, lavaderoId);
    expect(lista.map((p) => [p.numero, p.cliente])).toEqual([
      [3, "Ana"],
      [2, "Juan"],
      [1, "Ana"],
    ]);
  });

  it("migraciones: el índice por teléfono existe y no es único", async () => {
    const res = (await db.execute(
      sql`select indexname, indexdef from pg_indexes where tablename = 'clientes'`,
    )) as unknown as { rows: { indexname: string; indexdef: string }[] };
    const deTelefono = res.rows.filter((i) => /telefono/.test(i.indexdef.split(" USING ")[1] ?? ""));
    expect(deTelefono.length).toBeGreaterThan(0);
    for (const i of deTelefono) expect(i.indexdef).not.toMatch(/UNIQUE/);
  });
});
