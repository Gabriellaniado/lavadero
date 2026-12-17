import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { pedidos, type Estado } from "@/db/schema";
import { cancelar, entregar, marcarListo } from "@/lib/pedidos/estado";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

let db: Db;
let lavaderoId: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  ({ id: lavaderoId } = await crearLavadero(db));
});

async function pedidoEn(estado: Estado): Promise<number> {
  const { id } = await crearPedidoDeTest(db, lavaderoId, { total: 1000, estado });
  return id;
}

function pagar(pedidoId: number, monto: number, anulado = false) {
  return crearPagoDeTest(db, lavaderoId, pedidoId, {
    monto,
    anuladoAt: anulado ? new Date() : null,
  });
}

async function estadoDe(pedidoId: number): Promise<Estado | undefined> {
  const [fila] = await db
    .select({ estado: pedidos.estado })
    .from(pedidos)
    .where(eq(pedidos.id, pedidoId));
  return fila?.estado;
}

it("marcarListo cambia sólo el pedido indicado", async () => {
  const id = await pedidoEn("recibido");
  const otro = await pedidoEn("recibido");
  await marcarListo(db, lavaderoId, id);
  expect([await estadoDe(id), await estadoDe(otro)]).toEqual(["listo", "recibido"]);
});

it("entregar mira el saldo de ese pedido y sólo sus pagos vigentes", async () => {
  const id = await pedidoEn("listo");
  const otro = await pedidoEn("listo");
  await pagar(otro, 1000);
  await pagar(id, 600);
  await pagar(id, 400, true);

  await expect(entregar(db, lavaderoId, id)).rejects.toMatchObject({
    codigo: "SALDO_PENDIENTE",
  });
  expect(await estadoDe(id)).toBe("listo");

  await pagar(id, 400);
  await entregar(db, lavaderoId, id);
  expect([await estadoDe(id), await estadoDe(otro)]).toEqual(["entregado", "listo"]);
});

it("cancelar lo impide un pago vigente propio, no uno anulado ni uno de otro pedido", async () => {
  const id = await pedidoEn("recibido");
  const otro = await pedidoEn("recibido");
  await pagar(otro, 1000);
  await pagar(id, 500, true);

  await expect(cancelar(db, lavaderoId, otro)).rejects.toMatchObject({
    codigo: "TIENE_PAGOS",
  });
  await cancelar(db, lavaderoId, id);
  expect([await estadoDe(id), await estadoDe(otro)]).toEqual(["cancelado", "recibido"]);
});

describe.each([
  ["marcarListo", marcarListo, "recibido"],
  ["entregar", entregar, "listo"],
  ["cancelar", cancelar, "recibido"],
] as const)("%s", (_nombre, accion, estado) => {
  it("pedido de otro lavadero lanza NO_ENCONTRADO y no cambia", async () => {
    const id = await pedidoEn(estado);
    const { id: ajeno } = await crearLavadero(db);
    await expect(accion(db, ajeno, id)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });
    expect(await estadoDe(id)).toBe(estado);
  });
});
