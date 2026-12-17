import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import type { Estado } from "@/db/schema";
import { contarPedidosPorEstado, listarPedidos } from "@/lib/pedidos/buscar";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;
let lav: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  lav = (await crearLavadero(db)).id;
});

const pedido = (
  numero: number,
  nombre: string,
  telefono: string | null = null,
  estado: Estado = "recibido",
  total = 1000,
) => crearPedidoDeTest(db, lav, { numero, nombre, telefono, estado, total });

const numeros = async (texto: string) =>
  (await listarPedidos(db, lav, { texto })).map((p) => p.numero);

describe("listado sin filtro", () => {
  it("sin pedidos devuelve lista vacía", async () => {
    expect(await listarPedidos(db, lav)).toEqual([]);
  });

  it("trae sólo recibidos y listos, por numero descendente", async () => {
    // insertados desordenados, para no pasar ordenando por id o fecha
    await pedido(2, "Beto", null, "listo");
    await pedido(4, "Dani", null, "cancelado");
    await pedido(1, "Ana", null, "recibido");
    await pedido(3, "Caro", null, "entregado");
    const res = await listarPedidos(db, lav);
    expect(res.map((p) => p.numero)).toEqual([2, 1]);
    expect(res.map((p) => p.estado)).toEqual(["listo", "recibido"]);
  });

  it("con texto y sin estado busca en todos los estados", async () => {
    await pedido(1, "Ana", null, "recibido");
    await pedido(2, "Ana", null, "listo");
    await pedido(3, "Ana", null, "entregado");
    await pedido(4, "Ana", null, "cancelado");
    expect(await numeros("ana")).toEqual([4, 3, 2, 1]);
  });

  it.each(["entregado", "cancelado"] as const)("sin pendientes (sólo un %s) da lista vacía", async (estado) => {
    await pedido(1, "Ana", null, estado);
    expect(await listarPedidos(db, lav)).toEqual([]);
  });

  it("ordena numéricamente y no como texto", async () => {
    await pedido(9, "A");
    await pedido(100, "B");
    await pedido(20, "C");
    const res = await listarPedidos(db, lav);
    expect(res.map((p) => p.numero)).toEqual([100, 20, 9]);
  });

  it("devuelve cliente, teléfono, total, saldo y el resto del resumen", async () => {
    const p = await pedido(7, "Ana Pérez", "5491123456789", "listo", 5000);
    await crearPagoDeTest(db, lav, p.id, { monto: 1500 });
    expect(await listarPedidos(db, lav)).toEqual([
      {
        id: p.id,
        numero: 7,
        cliente: "Ana Pérez",
        telefono: "5491123456789",
        estado: "listo",
        total: 5000,
        saldo: 3500,
        createdAt: expect.any(Date),
      },
    ]);
  });

  it("un cliente sin teléfono viene con telefono null", async () => {
    await pedido(1, "Ana");
    const [r] = await listarPedidos(db, lav);
    expect(r.telefono).toBeNull();
  });
});

describe("filtro por estado", () => {
  beforeEach(async () => {
    await pedido(1, "Ana", null, "listo");
    await pedido(2, "Beto", null, "recibido");
    await pedido(3, "Ana María", null, "listo");
    await pedido(4, "Dani", null, "entregado");
    await pedido(5, "Ana Luz", null, "cancelado");
  });

  it('estado "listo" trae sólo los listos', async () => {
    const res = await listarPedidos(db, lav, { estado: "listo" });
    expect(res.map((p) => p.numero)).toEqual([3, 1]);
  });

  it.each([
    ["recibido", [2]],
    ["entregado", [4]],
    ["cancelado", [5]],
  ] as [Estado, number[]][])("estado %s", async (estado, esperados) => {
    const res = await listarPedidos(db, lav, { estado });
    expect(res.map((p) => p.numero)).toEqual(esperados);
  });

  it("se combina con el texto", async () => {
    const res = await listarPedidos(db, lav, { estado: "listo", texto: "ana" });
    expect(res.map((p) => p.numero)).toEqual([3, 1]);
  });
});

describe("búsqueda por número", () => {
  beforeEach(async () => {
    await pedido(142, "Ana", "5491155550000");
    await pedido(7, "Beto", "5491166660000");
  });

  it.each(["142", "#142"])("%s incluye el pedido 142", async (texto) => {
    expect(await numeros(texto)).toContain(142);
  });

  it.each(["999999", "#999999"])("%s da lista vacía", async (texto) => {
    expect(await numeros(texto)).toEqual([]);
  });
});

describe("búsqueda por nombre", () => {
  beforeEach(async () => {
    await pedido(1, "Ana Gómez");
    await pedido(2, "Beto");
    await pedido(3, "MARIANA");
    await pedido(4, "Juliana");
    await pedido(5, "Carlos");
  });

  it.each(["ana", "ANA", "aNa"])("%s, sin distinguir mayúsculas", async (texto) => {
    expect(await numeros(texto)).toEqual([4, 3, 1]);
  });

  it("un texto que no está en ningún nombre da vacío", async () => {
    expect(await numeros("zzz")).toEqual([]);
  });
});

describe("búsqueda por teléfono", () => {
  beforeEach(async () => {
    await pedido(1, "Ana", "5491123456789");
    await pedido(2, "Beto", "5491198761111");
    await pedido(3, "Caro", null);
    await pedido(4, "Dani", "5493512345678");
  });

  it('"2345-6789" encuentra por los dígitos del teléfono', async () => {
    expect(await numeros("2345-6789")).toEqual([1]);
  });

  it("trae todos los teléfonos que contienen los dígitos", async () => {
    expect(await numeros("2345")).toEqual([4, 1]);
  });
});

describe("comodines literales", () => {
  beforeEach(async () => {
    await pedido(1, "Promo 100% algodón");
    await pedido(2, "Juan_Carlos");
    await pedido(3, "Ana");
    await pedido(4, "JuanXCarlos");
  });

  it("% se toma literal", async () => {
    expect(await numeros("%")).toEqual([1]);
  });

  it("_ se toma literal", async () => {
    expect(await numeros("_")).toEqual([2]);
  });

  it("_ en medio del texto no matchea cualquier caracter", async () => {
    expect(await numeros("n_C")).toEqual([2]);
  });

  it("% en medio del texto no matchea cualquier secuencia", async () => {
    expect(await numeros("P%algodón")).toEqual([]);
  });
});

describe("saldo", () => {
  it("sin pagos es el total", async () => {
    await pedido(1, "Ana", null, "recibido", 3000);
    const [r] = await listarPedidos(db, lav);
    expect(r.saldo).toBe(3000);
  });

  it("descuenta sólo los pagos no anulados", async () => {
    const p = await pedido(1, "Ana", null, "recibido", 3000);
    await crearPagoDeTest(db, lav, p.id, { monto: 1000 });
    await crearPagoDeTest(db, lav, p.id, { monto: 700, anuladoAt: new Date() });
    const [r] = await listarPedidos(db, lav);
    expect(r.saldo).toBe(2000);
  });

  it("con todos los pagos anulados el pedido sigue apareciendo con saldo total", async () => {
    const p = await pedido(1, "Ana", null, "recibido", 3000);
    await crearPagoDeTest(db, lav, p.id, { monto: 1000, anuladoAt: new Date() });
    const res = await listarPedidos(db, lav);
    expect(res.map((r) => r.saldo)).toEqual([3000]);
  });

  it("un pedido con varios pagos aparece una sola vez", async () => {
    const p = await pedido(1, "Ana", null, "recibido", 3000);
    await crearPagoDeTest(db, lav, p.id, { monto: 500 });
    await crearPagoDeTest(db, lav, p.id, { monto: 500, medio: "tarjeta" });
    await crearPagoDeTest(db, lav, p.id, { monto: 500, medio: "transferencia" });
    const res = await listarPedidos(db, lav);
    expect(res).toHaveLength(1);
    expect(res[0].total).toBe(3000);
    expect(res[0].saldo).toBe(1500);
  });

  it("los pagos de un pedido no afectan el saldo de otro, también al buscar", async () => {
    const a = await pedido(1, "Ana", null, "listo", 3000);
    const b = await pedido(2, "Ana María", null, "listo", 2000);
    await crearPagoDeTest(db, lav, a.id, { monto: 1000 });
    await crearPagoDeTest(db, lav, b.id, { monto: 2000 });
    const res = await listarPedidos(db, lav, { texto: "ana", estado: "listo" });
    expect(res.map((r) => [r.numero, r.total, r.saldo])).toEqual([
      [2, 2000, 0],
      [1, 3000, 2000],
    ]);
  });
});

describe("aislamiento", () => {
  let propio: number;

  beforeEach(async () => {
    propio = (await pedido(1, "Ana", "5491123456789", "listo")).id;
    const otro = (await crearLavadero(db)).id;
    await crearPedidoDeTest(db, otro, {
      total: 1000,
      numero: 142,
      nombre: "Ana Ajena",
      telefono: "5491123456789",
      estado: "listo",
    });
  });

  it.each([
    ["sin filtro", undefined],
    ["por estado", { estado: "listo" as Estado }],
    ["por nombre", { texto: "ana" }],
    ["por teléfono", { texto: "2345-6789" }],
  ])("%s, sólo vienen los propios", async (_caso, filtro) => {
    const res = await listarPedidos(db, lav, filtro);
    expect(res.map((p) => p.id)).toEqual([propio]);
  });

  it.each(["142", "#142", "Ajena"])("%s no encuentra el pedido ajeno", async (texto) => {
    const res = await listarPedidos(db, lav, { texto });
    expect(res.every((p) => p.id === propio)).toBe(true);
  });
});

describe("contarPedidosPorEstado", () => {
  it("sin pedidos da 0 en todos los estados", async () => {
    expect(await contarPedidosPorEstado(db, lav)).toEqual({
      recibido: 0,
      listo: 0,
      entregado: 0,
      cancelado: 0,
    });
  });

  it("cuenta por estado, con 0 en los estados sin pedidos", async () => {
    await pedido(1, "Ana", null, "recibido");
    await pedido(2, "Beto", null, "recibido");
    await pedido(3, "Caro", null, "entregado");
    expect(await contarPedidosPorEstado(db, lav)).toEqual({
      recibido: 2,
      listo: 0,
      entregado: 1,
      cancelado: 0,
    });
  });

  it("no multiplica por la cantidad de pagos", async () => {
    const p = await pedido(1, "Ana", null, "listo", 3000);
    await crearPagoDeTest(db, lav, p.id, { monto: 500 });
    await crearPagoDeTest(db, lav, p.id, { monto: 500 });
    expect((await contarPedidosPorEstado(db, lav)).listo).toBe(1);
  });

  it("no cuenta pedidos de otro lavadero", async () => {
    await pedido(1, "Ana", null, "cancelado");
    const otro = (await crearLavadero(db)).id;
    await crearPedidoDeTest(db, otro, { total: 1000, estado: "listo" });
    await crearPedidoDeTest(db, otro, { total: 1000, estado: "cancelado" });
    expect(await contarPedidosPorEstado(db, lav)).toEqual({
      recibido: 0,
      listo: 0,
      entregado: 0,
      cancelado: 1,
    });
  });
});
