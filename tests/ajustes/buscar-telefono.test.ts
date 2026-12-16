import { describe, expect, it } from "vitest";
import { listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPedidoDeTest,
} from "../helpers/db";

describe("listarPedidos: búsqueda por teléfono como lo tipea la gente", () => {
  const telefono = "5491123456789";
  const texto = "011 15-2345-6789";

  it("encuentra el pedido del cliente con el teléfono normalizado", async () => {
    const db = await crearDbDeTest();
    const { id } = await crearLavadero(db);
    const pedido = await crearPedidoDeTest(db, id, { total: 1000, telefono });
    await crearPedidoDeTest(db, id, { total: 1000, telefono: "5491198765432" });
    await crearPedidoDeTest(db, id, { total: 1000, telefono: null });

    const resultado = await listarPedidos(db, id, { texto });

    expect(resultado.map((p) => p.id)).toEqual([pedido.id]);
  });

  it("no trae pedidos de otro lavadero con ese teléfono", async () => {
    const db = await crearDbDeTest();
    const propio = await crearLavadero(db);
    const ajeno = await crearLavadero(db);
    const pedido = await crearPedidoDeTest(db, propio.id, { total: 1000, telefono });
    await crearPedidoDeTest(db, ajeno.id, { total: 1000, telefono });

    const resultado = await listarPedidos(db, propio.id, { texto });

    expect(resultado.map((p) => p.id)).toEqual([pedido.id]);
  });
});
