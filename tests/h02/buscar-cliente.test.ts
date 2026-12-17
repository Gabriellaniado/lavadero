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
  const telefono = "11 2345 6789";
  const crear = (nombre: string, tel = telefono) =>
    crearPedido(db, lavaderoId, { nombre, telefono: tel, total: 1000 });

  beforeEach(async () => {
    db = await crearDbDeTest();
    lavaderoId = (await crearLavadero(db)).id;
    await crear("Ana");
  });

  it.each(["Ana", "ana", "  aNa "])("mismo teléfono y nombre %j reutiliza el cliente", async (nombre) => {
    await crear(nombre, "+54 9 11 2345-6789");
    expect(await db.select().from(clientes)).toHaveLength(1);
  });

  it("no distingue mayúsculas con acentos", async () => {
    await crear("José Núñez", "11 9999 8888");
    await crear("JOSÉ NÚÑEZ", "11 9999 8888");
    expect(await db.select().from(clientes)).toHaveLength(2);
  });

  it.each(["Juan", "Ana María"])("mismo teléfono con otro nombre (%s) crea otro cliente", async (nombre) => {
    await crear(nombre);
    const filas = await db.select().from(clientes);
    expect(filas.map((c) => c.nombre).sort()).toEqual(["Ana", nombre].sort());
    expect(new Set(filas.map((c) => c.telefono))).toEqual(new Set(["5491123456789"]));
  });

  it("con el teléfono compartido, cada uno vuelve a su propio cliente", async () => {
    await crear("Juan");
    await crear("juan");
    await crear("Ana");
    expect(await db.select().from(clientes)).toHaveLength(2);
  });

  it("el pedido de Juan figura a nombre de Juan y los de Ana siguen a nombre de Ana", async () => {
    await crear("Juan");
    await crear("Ana");
    const lista = await listarPedidos(db, lavaderoId);
    expect(lista.map((p) => [p.numero, p.cliente])).toEqual([
      [3, "Ana"],
      [2, "Juan"],
      [1, "Ana"],
    ]);
  });

  it("el índice único por teléfono no existe y queda un índice común", async () => {
    const res = (await db.execute(
      sql`select indexname, indexdef from pg_indexes where tablename = 'clientes'`,
    )) as unknown as { rows: { indexname: string; indexdef: string }[] };
    const deTelefono = res.rows.filter((i) => /telefono/.test(i.indexdef.split(" USING ")[1] ?? ""));
    expect(deTelefono.length).toBeGreaterThan(0);
    for (const i of deTelefono) expect(i.indexdef).not.toMatch(/UNIQUE/);
  });
});
