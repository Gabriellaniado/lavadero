import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPedidoDeTest,
} from "../helpers/db";

let db: Db;
let lav: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
});

const pedido = (numero: number, nombre: string, telefono: string | null = null) =>
  crearPedidoDeTest(db, lav, { numero, nombre, telefono, total: 1000 });
const numeros = async (texto: string) =>
  (await listarPedidos(db, lav, { texto })).map((p) => p.numero);

describe("menos de 4 dígitos", () => {
  beforeEach(async () => {
    await pedido(9, "Ana");
    await pedido(20, "Lavado 9 de julio");
    await pedido(30, "Beto", "5491123456789");
  });

  it("9: primero el pedido #9, después el nombre que lo contiene, sin teléfonos", async () => {
    expect(await numeros("9")).toEqual([9, 20]);
  });

  it("#9: sólo el pedido #9", async () => {
    expect(await numeros("#9")).toEqual([9]);
  });

  it.each(["789", "549"])("%s no matchea contra teléfonos", async (texto) => {
    expect(await numeros(texto)).toEqual([]);
  });

  it("la búsqueda por nombre no cambia", async () => {
    expect(await numeros("julio")).toEqual([20]);
  });
});

describe("desde 4 dígitos", () => {
  beforeEach(async () => {
    await pedido(1234, "Ana");
    await pedido(1300, "Beto", "5491155551234");
    await pedido(1400, "Caro", "5491112340000");
    await pedido(1500, "Dani", "5491155550000");
  });

  it.each(["1234", "#1234"])("%s: primero el #1234 y después los teléfonos, por número descendente", async (texto) => {
    expect(await numeros(texto)).toEqual([1234, 1400, 1300]);
  });

  it("con límite, el pedido del número no queda afuera", async () => {
    const res = await listarPedidos(db, lav, { texto: "1234", estado: "recibido", limite: 2 });
    expect(res.map((p) => p.numero)).toEqual([1234, 1400]);
  });
});
