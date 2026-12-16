import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { clientes, lavaderos, pagos, pedidos } from "@/db/schema";
import { verificarPassword } from "@/lib/password";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;

beforeEach(async () => {
  db = await crearDbDeTest();
});

describe("crearLavadero", () => {
  it("sin opciones inserta un lavadero y devuelve su id", async () => {
    const { id } = await crearLavadero(db);

    const filas = await db.select().from(lavaderos);
    expect(filas).toHaveLength(1);
    expect(filas[0].id).toBe(id);
  });

  it("se puede llamar varias veces sin opciones en la misma db", async () => {
    const a = await crearLavadero(db);
    const b = await crearLavadero(db);

    expect(a.id).not.toBe(b.id);
    expect(await db.select().from(lavaderos)).toHaveLength(2);
  });

  it("guarda el usuario y el nombre indicados", async () => {
    const { id } = await crearLavadero(db, {
      usuario: "espuma",
      nombre: "Lavadero Espuma",
    });

    const [fila] = await db.select().from(lavaderos).where(eq(lavaderos.id, id));
    expect(fila).toMatchObject({ usuario: "espuma", nombre: "Lavadero Espuma" });
  });

  it("guarda la contraseña hasheada y verificable", async () => {
    const { id } = await crearLavadero(db, { password: "secreta" });

    const [fila] = await db.select().from(lavaderos).where(eq(lavaderos.id, id));
    expect(fila.passwordHash).not.toBe("secreta");
    expect(await verificarPassword("secreta", fila.passwordHash)).toBe(true);
    expect(await verificarPassword("otra", fila.passwordHash)).toBe(false);
  });
});

describe("crearPedidoDeTest", () => {
  let lavaderoId: number;

  beforeEach(async () => {
    ({ id: lavaderoId } = await crearLavadero(db));
  });

  it("devuelve id, numero y clienteId de filas realmente insertadas", async () => {
    const res = await crearPedidoDeTest(db, lavaderoId, { total: 8000 });

    const [pedido] = await db.select().from(pedidos).where(eq(pedidos.id, res.id));
    expect(pedido).toMatchObject({
      lavaderoId,
      clienteId: res.clienteId,
      numero: res.numero,
      total: 8000,
    });

    const [cliente] = await db
      .select()
      .from(clientes)
      .where(eq(clientes.id, res.clienteId));
    expect(cliente.lavaderoId).toBe(lavaderoId);
  });

  it("respeta el numero indicado", async () => {
    const res = await crearPedidoDeTest(db, lavaderoId, { total: 1000, numero: 42 });

    expect(res.numero).toBe(42);
    const [pedido] = await db.select().from(pedidos).where(eq(pedidos.id, res.id));
    expect(pedido.numero).toBe(42);
  });

  it("sin numero, dos pedidos del mismo lavadero no chocan", async () => {
    const a = await crearPedidoDeTest(db, lavaderoId, { total: 1000 });
    const b = await crearPedidoDeTest(db, lavaderoId, { total: 2000 });

    expect(a.id).not.toBe(b.id);
    expect(a.numero).not.toBe(b.numero);
  });

  it.each(["recibido", "listo", "entregado", "cancelado"] as const)(
    "respeta el estado %s",
    async (estado) => {
      const { id } = await crearPedidoDeTest(db, lavaderoId, { total: 1000, estado });

      const [pedido] = await db.select().from(pedidos).where(eq(pedidos.id, id));
      expect(pedido.estado).toBe(estado);
    },
  );

  it("guarda el nombre y el telefono en el cliente", async () => {
    const { clienteId } = await crearPedidoDeTest(db, lavaderoId, {
      total: 1000,
      nombre: "Ana",
      telefono: "5491122334455",
    });

    const [cliente] = await db.select().from(clientes).where(eq(clientes.id, clienteId));
    expect(cliente).toMatchObject({
      lavaderoId,
      nombre: "Ana",
      telefono: "5491122334455",
    });
  });

  it("acepta telefono null", async () => {
    const { clienteId } = await crearPedidoDeTest(db, lavaderoId, {
      total: 1000,
      telefono: null,
    });

    const [cliente] = await db.select().from(clientes).where(eq(clientes.id, clienteId));
    expect(cliente.telefono).toBeNull();
  });
});

describe("crearPagoDeTest", () => {
  let lavaderoId: number;
  let pedidoId: number;

  beforeEach(async () => {
    ({ id: lavaderoId } = await crearLavadero(db));
    ({ id: pedidoId } = await crearPedidoDeTest(db, lavaderoId, { total: 8000 }));
  });

  it("inserta un pago vigente del pedido y devuelve su id", async () => {
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, { monto: 3000 });

    const filas = await db.select().from(pagos);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({
      id,
      lavaderoId,
      pedidoId,
      monto: 3000,
      anuladoAt: null,
    });
  });

  it.each(["efectivo", "transferencia", "mercado_pago", "tarjeta"] as const)(
    "respeta el medio %s",
    async (medio) => {
      const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, {
        monto: 1000,
        medio,
      });

      const [pago] = await db.select().from(pagos).where(eq(pagos.id, id));
      expect(pago.medio).toBe(medio);
    },
  );

  it("respeta createdAt", async () => {
    const createdAt = new Date("2026-03-10T15:30:00.000Z");
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, {
      monto: 1000,
      createdAt,
    });

    const [pago] = await db.select().from(pagos).where(eq(pagos.id, id));
    expect(pago.createdAt).toEqual(createdAt);
  });

  it("respeta anuladoAt con fecha", async () => {
    const anuladoAt = new Date("2026-03-11T10:00:00.000Z");
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, {
      monto: 1000,
      anuladoAt,
    });

    const [pago] = await db.select().from(pagos).where(eq(pagos.id, id));
    expect(pago.anuladoAt).toEqual(anuladoAt);
  });

  it("respeta anuladoAt null explícito", async () => {
    const { id } = await crearPagoDeTest(db, lavaderoId, pedidoId, {
      monto: 1000,
      anuladoAt: null,
    });

    const [pago] = await db.select().from(pagos).where(eq(pagos.id, id));
    expect(pago.anuladoAt).toBeNull();
  });
});
