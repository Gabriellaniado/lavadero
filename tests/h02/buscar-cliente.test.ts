import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { buscarClientePorTelefono } from "@/lib/pedidos/crear";
import { crearDbDeTest, crearLavadero, crearPedidoDeTest } from "../helpers/db";

describe("buscarClientePorTelefono", () => {
  let db: Db;
  let lavaderoId: number;
  let otroId: number;
  let clienteId: number;

  beforeEach(async () => {
    db = await crearDbDeTest();
    lavaderoId = (await crearLavadero(db)).id;
    otroId = (await crearLavadero(db)).id;
    ({ clienteId } = await crearPedidoDeTest(db, lavaderoId, {
      total: 1000,
      nombre: "Ana",
      telefono: "5491123456789",
    }));
  });

  it.each([
    "011 15-2345-6789",
    "11 2345 6789",
    "+54 9 11 2345-6789",
    "54 11 2345 6789",
    "5491123456789",
  ])("devuelve id y nombre buscando %j", async (telefono) => {
    await expect(buscarClientePorTelefono(db, lavaderoId, telefono)).resolves.toEqual({
      id: clienteId,
      nombre: "Ana",
    });
  });

  it.each(["11 9999 8888", "", "123", "abc", "15 2345 6789"])(
    "devuelve null buscando %j",
    async (telefono) => {
      await expect(buscarClientePorTelefono(db, lavaderoId, telefono)).resolves.toBeNull();
    },
  );

  it("nunca devuelve un cliente de otro lavadero", async () => {
    await expect(buscarClientePorTelefono(db, otroId, "11 2345 6789")).resolves.toBeNull();
  });

  it("con el mismo teléfono en dos lavaderos devuelve el propio", async () => {
    const ajeno = await crearPedidoDeTest(db, otroId, {
      total: 1000,
      nombre: "Beto",
      telefono: "5491123456789",
    });
    await expect(buscarClientePorTelefono(db, otroId, "11 2345 6789")).resolves.toEqual({
      id: ajeno.clienteId,
      nombre: "Beto",
    });
    await expect(buscarClientePorTelefono(db, lavaderoId, "11 2345 6789")).resolves.toEqual({
      id: clienteId,
      nombre: "Ana",
    });
  });
});
