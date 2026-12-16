import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, lavaderos, pagos, pedidos } from "@/db/schema";
import {
  crearDbDeTest,
  crearLavadero,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

describe("crearDbDeTest", () => {
  let db: Db;

  beforeEach(async () => {
    db = await crearDbDeTest();
  });

  describe("tablas", () => {
    it("lavaderos arranca vacía", async () => {
      expect(await db.select().from(lavaderos)).toHaveLength(0);
    });

    it("clientes arranca vacía", async () => {
      expect(await db.select().from(clientes)).toHaveLength(0);
    });

    it("pedidos arranca vacía", async () => {
      expect(await db.select().from(pedidos)).toHaveLength(0);
    });

    it("pagos arranca vacía", async () => {
      expect(await db.select().from(pagos)).toHaveLength(0);
    });
  });

  describe("usuario único", () => {
    it("rechaza dos lavaderos con el mismo usuario", async () => {
      await db
        .insert(lavaderos)
        .values({ nombre: "Uno", usuario: "repetido", passwordHash: "h" });

      await expect(
        db
          .insert(lavaderos)
          .values({ nombre: "Dos", usuario: "repetido", passwordHash: "h" }),
      ).rejects.toThrow();

      expect(await db.select().from(lavaderos)).toHaveLength(1);
    });

    it("acepta dos lavaderos con usuarios distintos", async () => {
      await db.insert(lavaderos).values([
        { nombre: "Uno", usuario: "uno", passwordHash: "h" },
        { nombre: "Uno", usuario: "dos", passwordHash: "h" },
      ]);

      expect(await db.select().from(lavaderos)).toHaveLength(2);
    });
  });

  describe("número de pedido único por lavadero", () => {
    it("rechaza el mismo número en el mismo lavadero", async () => {
      const { id } = await crearLavadero(db);
      await crearPedidoDeTest(db, id, { total: 1000, numero: 7 });

      await expect(
        crearPedidoDeTest(db, id, { total: 2000, numero: 7 }),
      ).rejects.toThrow();

      expect(await db.select().from(pedidos)).toHaveLength(1);
    });

    it("acepta el mismo número en lavaderos distintos", async () => {
      const a = await crearLavadero(db);
      const b = await crearLavadero(db);
      await crearPedidoDeTest(db, a.id, { total: 1000, numero: 7 });
      await crearPedidoDeTest(db, b.id, { total: 1000, numero: 7 });

      expect(await db.select().from(pedidos)).toHaveLength(2);
    });
  });

  describe("teléfono único por lavadero sólo si no es null", () => {
    const telefono = "5491122334455";

    it("rechaza el mismo teléfono en el mismo lavadero", async () => {
      const { id } = await crearLavadero(db);
      await db
        .insert(clientes)
        .values({ lavaderoId: id, nombre: "Ana", telefono });

      await expect(
        db.insert(clientes).values({ lavaderoId: id, nombre: "Beto", telefono }),
      ).rejects.toThrow();

      expect(await db.select().from(clientes)).toHaveLength(1);
    });

    it("acepta el mismo teléfono en lavaderos distintos", async () => {
      const a = await crearLavadero(db);
      const b = await crearLavadero(db);
      await db.insert(clientes).values([
        { lavaderoId: a.id, nombre: "Ana", telefono },
        { lavaderoId: b.id, nombre: "Ana", telefono },
      ]);

      expect(await db.select().from(clientes)).toHaveLength(2);
    });

    it("acepta varios clientes sin teléfono en el mismo lavadero", async () => {
      const { id } = await crearLavadero(db);
      await db
        .insert(clientes)
        .values({ lavaderoId: id, nombre: "Ana", telefono: null });
      await db
        .insert(clientes)
        .values({ lavaderoId: id, nombre: "Beto", telefono: null });

      expect(await db.select().from(clientes)).toHaveLength(2);
    });
  });

  describe("aislamiento entre instancias", () => {
    it("lo escrito en una instancia no se ve en otra ya creada", async () => {
      const otra = await crearDbDeTest();
      const { id } = await crearLavadero(db);
      await crearPedidoDeTest(db, id, { total: 1000 });

      expect(await otra.select().from(lavaderos)).toHaveLength(0);
      expect(await otra.select().from(clientes)).toHaveLength(0);
      expect(await otra.select().from(pedidos)).toHaveLength(0);
    });

    it("una instancia creada después arranca vacía", async () => {
      await crearLavadero(db);
      const nueva = await crearDbDeTest();

      expect(await nueva.select().from(lavaderos)).toHaveLength(0);
    });

    it("el mismo usuario puede existir en dos instancias", async () => {
      const otra = await crearDbDeTest();
      await crearLavadero(db, { usuario: "mismo" });

      await expect(
        crearLavadero(otra, { usuario: "mismo" }),
      ).resolves.toMatchObject({ id: expect.any(Number) });
    });
  });
});
