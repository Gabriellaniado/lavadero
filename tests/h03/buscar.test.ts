import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import type { Estado } from "@/db/schema";
import { contarPedidosPorEstado, listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

// Sólo lecturas: todos los tests comparten la misma base.
let db: Db;
let lav: number;
let vacio: number;
let idAna: number;

beforeAll(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
  vacio = (await crearLavadero(db)).id;
  const otro = (await crearLavadero(db)).id;

  const pedido = (numero: number, nombre: string, estado: Estado, telefono: string | null = null) =>
    crearPedidoDeTest(db, lav, { numero, nombre, telefono, estado, total: 3000 });

  // Insertados desordenados, para no pasar ordenando por id.
  await pedido(20, "Juan_Carlos", "listo", "5491198761111");
  // Sólo pagos anulados: tiene que seguir apareciendo en el listado.
  const soloAnulados = await pedido(100, "JuanXCarlos", "recibido");
  await crearPagoDeTest(db, lav, soloAnulados.id, { monto: 900, anuladoAt: new Date() });
  idAna = (await pedido(9, "Ana Gómez", "listo", "5491123456789")).id;
  await pedido(30, "MARIANA", "entregado");
  await pedido(40, "Juliana", "cancelado");
  await pedido(50, "Promo 100% algodón", "entregado");

  await crearPagoDeTest(db, lav, idAna, { monto: 500 });
  await crearPagoDeTest(db, lav, idAna, { monto: 500, medio: "tarjeta" });
  await crearPagoDeTest(db, lav, idAna, { monto: 700, anuladoAt: new Date() });

  await crearPedidoDeTest(db, otro, {
    total: 1000,
    numero: 142,
    nombre: "Ana Ajena",
    telefono: "5491123456789",
    estado: "listo",
  });
});

const numeros = async (filtro?: Parameters<typeof listarPedidos>[2]) =>
  (await listarPedidos(db, lav, filtro)).map((p) => p.numero);

describe("listarPedidos", () => {
  it("sin filtro trae sólo recibidos y listos, por número descendente (no como texto)", async () => {
    expect(await numeros()).toEqual([100, 20, 9]);
  });

  it("con texto y sin estado busca en todos los estados, sin distinguir mayúsculas", async () => {
    expect(await numeros({ texto: "aNa" })).toEqual([40, 30, 9]);
  });

  it("filtra por estado, solo y combinado con texto", async () => {
    expect(await numeros({ estado: "entregado" })).toEqual([50, 30]);
    expect(await numeros({ estado: "entregado", texto: "ana" })).toEqual([30]);
  });

  it("busca por número, con y sin #", async () => {
    expect(await numeros({ texto: "20" })).toEqual([20]);
    expect(await numeros({ texto: "#20" })).toEqual([20]);
    expect(await numeros({ texto: "#999999" })).toEqual([]);
  });

  it.each(["2345-6789", "011 15-2345-6789"])("busca por teléfono tipeando %j", async (texto) => {
    expect(await numeros({ texto })).toEqual([9]);
  });

  it("% y _ se toman literales", async () => {
    expect(await numeros({ texto: "%" })).toEqual([50]);
    expect(await numeros({ texto: "n_C" })).toEqual([20]);
    expect(await numeros({ texto: "P%algodón" })).toEqual([]);
  });

  it("arma el resumen con el saldo de los pagos vigentes, una fila por pedido", async () => {
    expect(await listarPedidos(db, lav, { texto: "gómez" })).toEqual([
      {
        id: idAna,
        numero: 9,
        cliente: "Ana Gómez",
        telefono: "5491123456789",
        estado: "listo",
        total: 3000,
        saldo: 2000,
        createdAt: expect.any(Date),
      },
    ]);
  });

  it("no trae pedidos de otro lavadero por ningún filtro", async () => {
    expect(await numeros({ estado: "listo" })).toEqual([20, 9]);
    expect(await numeros({ texto: "2345-6789" })).toEqual([9]);
    for (const texto of ["142", "#142", "Ajena"]) {
      expect(await numeros({ texto })).toEqual([]);
    }
  });
});

describe("contarPedidosPorEstado", () => {
  it("cuenta pedidos (no pagos) por estado, sólo del lavadero", async () => {
    expect(await contarPedidosPorEstado(db, lav)).toEqual({
      recibido: 1,
      listo: 2,
      entregado: 2,
      cancelado: 1,
    });
  });

  it("sin pedidos da 0 en todos los estados", async () => {
    expect(await contarPedidosPorEstado(db, vacio)).toEqual({
      recibido: 0,
      listo: 0,
      entregado: 0,
      cancelado: 0,
    });
  });
});
