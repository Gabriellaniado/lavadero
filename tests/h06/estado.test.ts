import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { pagos, pedidos, type Estado } from "@/db/schema";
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

async function pedidoEn(estado: Estado, total = 1000): Promise<number> {
  const { id } = await crearPedidoDeTest(db, lavaderoId, { total, estado });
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

function pagosDe(pedidoId: number) {
  return db
    .select()
    .from(pagos)
    .where(eq(pagos.pedidoId, pedidoId))
    .orderBy(asc(pagos.id));
}

describe("marcarListo", () => {
  it("pasa de recibido a listo", async () => {
    const id = await pedidoEn("recibido");
    await expect(marcarListo(db, lavaderoId, id)).resolves.toBeUndefined();
    expect(await estadoDe(id)).toBe("listo");
  });

  it("pasa a listo aunque tenga pagos vigentes", async () => {
    const id = await pedidoEn("recibido");
    await pagar(id, 400);
    await marcarListo(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("listo");
  });

  it("sólo cambia el pedido indicado", async () => {
    const id = await pedidoEn("recibido");
    const otro = await pedidoEn("recibido");
    await marcarListo(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("listo");
    expect(await estadoDe(otro)).toBe("recibido");
  });

  it.each(["listo", "entregado", "cancelado"] as const)(
    "desde %s lanza TRANSICION_INVALIDA y no cambia el estado",
    async (estado) => {
      const id = await pedidoEn(estado);
      await expect(marcarListo(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TRANSICION_INVALIDA",
      });
      expect(await estadoDe(id)).toBe(estado);
    },
  );
});

describe("entregar", () => {
  it("pasa de listo a entregado con un pago por el total", async () => {
    const id = await pedidoEn("listo");
    await pagar(id, 1000);
    await expect(entregar(db, lavaderoId, id)).resolves.toBeUndefined();
    expect(await estadoDe(id)).toBe("entregado");
  });

  it("pasa a entregado con varios pagos que suman el total", async () => {
    const id = await pedidoEn("listo");
    await pagar(id, 600);
    await pagar(id, 400);
    await entregar(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("entregado");
  });

  it("los pagos anulados no afectan un saldo ya en 0", async () => {
    const id = await pedidoEn("listo");
    await pagar(id, 1000);
    await pagar(id, 500, true);
    await entregar(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("entregado");
  });

  it("sólo cambia el pedido indicado", async () => {
    const id = await pedidoEn("listo");
    const otro = await pedidoEn("listo");
    await pagar(id, 1000);
    await pagar(otro, 1000);
    await entregar(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("entregado");
    expect(await estadoDe(otro)).toBe("listo");
  });

  it.each([
    ["sin pagos", [] as { monto: number; anulado: boolean }[]],
    ["con pago parcial", [{ monto: 400, anulado: false }]],
    ["faltando un peso", [{ monto: 999, anulado: false }]],
    ["con el pago total anulado", [{ monto: 1000, anulado: true }]],
    [
      "con parcial vigente y el resto anulado",
      [
        { monto: 600, anulado: false },
        { monto: 400, anulado: true },
      ],
    ],
  ])("listo %s lanza SALDO_PENDIENTE y sigue listo", async (_caso, lista) => {
    const id = await pedidoEn("listo");
    for (const p of lista) await pagar(id, p.monto, p.anulado);
    await expect(entregar(db, lavaderoId, id)).rejects.toMatchObject({
      codigo: "SALDO_PENDIENTE",
    });
    expect(await estadoDe(id)).toBe("listo");
  });

  it("el saldo se calcula sobre el pedido indicado, no sobre otros", async () => {
    const id = await pedidoEn("listo");
    const otro = await pedidoEn("listo");
    await pagar(otro, 1000);
    await expect(entregar(db, lavaderoId, id)).rejects.toMatchObject({
      codigo: "SALDO_PENDIENTE",
    });
    expect(await estadoDe(id)).toBe("listo");
  });

  describe.each(["recibido", "entregado", "cancelado"] as const)(
    "desde %s",
    (estado) => {
      it("con saldo 0 lanza TRANSICION_INVALIDA y no cambia el estado", async () => {
        const id = await pedidoEn(estado);
        await pagar(id, 1000);
        await expect(entregar(db, lavaderoId, id)).rejects.toMatchObject({
          codigo: "TRANSICION_INVALIDA",
        });
        expect(await estadoDe(id)).toBe(estado);
      });

      it("con saldo pendiente el estado tiene precedencia: TRANSICION_INVALIDA", async () => {
        const id = await pedidoEn(estado);
        await expect(entregar(db, lavaderoId, id)).rejects.toMatchObject({
          codigo: "TRANSICION_INVALIDA",
        });
        expect(await estadoDe(id)).toBe(estado);
      });
    },
  );
});

describe("cancelar", () => {
  describe.each(["recibido", "listo"] as const)("desde %s", (estado) => {
    it("sin pagos pasa a cancelado", async () => {
      const id = await pedidoEn(estado);
      await expect(cancelar(db, lavaderoId, id)).resolves.toBeUndefined();
      expect(await estadoDe(id)).toBe("cancelado");
    });

    it("con todos los pagos anulados pasa a cancelado", async () => {
      const id = await pedidoEn(estado);
      await pagar(id, 400, true);
      await pagar(id, 600, true);
      await cancelar(db, lavaderoId, id);
      expect(await estadoDe(id)).toBe("cancelado");
    });

    it.each([
      ["parcial", 400],
      ["por el total", 1000],
      ["de un peso", 1],
    ])(
      "con un pago vigente %s lanza TIENE_PAGOS y no cambia nada",
      async (_caso, monto) => {
        const id = await pedidoEn(estado);
        await pagar(id, monto);
        const antes = await pagosDe(id);
        await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
          codigo: "TIENE_PAGOS",
        });
        expect(await estadoDe(id)).toBe(estado);
        expect(await pagosDe(id)).toEqual(antes);
      },
    );

    it("con pagos anulados y uno vigente lanza TIENE_PAGOS", async () => {
      const id = await pedidoEn(estado);
      await pagar(id, 500, true);
      await pagar(id, 100);
      await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TIENE_PAGOS",
      });
      expect(await estadoDe(id)).toBe(estado);
    });

    it("un pedido de total 0 con un pago vigente lanza TIENE_PAGOS", async () => {
      const id = await pedidoEn(estado, 0);
      await pagar(id, 100);
      await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TIENE_PAGOS",
      });
      expect(await estadoDe(id)).toBe(estado);
    });
  });

  it("los pagos vigentes de otro pedido no impiden cancelar", async () => {
    const id = await pedidoEn("recibido");
    const otro = await pedidoEn("recibido");
    await pagar(otro, 1000);
    await cancelar(db, lavaderoId, id);
    expect(await estadoDe(id)).toBe("cancelado");
    expect(await estadoDe(otro)).toBe("recibido");
  });

  describe.each(["entregado", "cancelado"] as const)("desde %s", (estado) => {
    it("sin pagos lanza TRANSICION_INVALIDA y no cambia el estado", async () => {
      const id = await pedidoEn(estado);
      await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TRANSICION_INVALIDA",
      });
      expect(await estadoDe(id)).toBe(estado);
    });

    it("con pagos anulados lanza TRANSICION_INVALIDA", async () => {
      const id = await pedidoEn(estado);
      await pagar(id, 1000, true);
      await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TRANSICION_INVALIDA",
      });
      expect(await estadoDe(id)).toBe(estado);
    });

    it("con pagos vigentes el estado tiene precedencia: TRANSICION_INVALIDA", async () => {
      const id = await pedidoEn(estado);
      await pagar(id, 1000);
      const antes = await pagosDe(id);
      await expect(cancelar(db, lavaderoId, id)).rejects.toMatchObject({
        codigo: "TRANSICION_INVALIDA",
      });
      expect(await estadoDe(id)).toBe(estado);
      expect(await pagosDe(id)).toEqual(antes);
    });
  });
});

describe.each([
  ["marcarListo", marcarListo],
  ["entregar", entregar],
  ["cancelar", cancelar],
] as const)("%s: aislamiento", (_nombre, accion) => {
  it("pedido inexistente lanza NO_ENCONTRADO", async () => {
    await expect(accion(db, lavaderoId, 999999)).rejects.toMatchObject({
      codigo: "NO_ENCONTRADO",
    });
  });

  // Cada estado, con y sin pago vigente: NO_ENCONTRADO precede a estado y a plata.
  const casos = (
    ["recibido", "listo", "entregado", "cancelado"] as const
  ).flatMap((estado) => [
    { estado, conPago: false },
    { estado, conPago: true },
  ]);

  it.each(casos)(
    "pedido de otro lavadero ($estado, pago vigente: $conPago) lanza NO_ENCONTRADO y no cambia",
    async ({ estado, conPago }) => {
      const id = await pedidoEn(estado);
      if (conPago) await pagar(id, 1000);
      const { id: ajeno } = await crearLavadero(db);
      await expect(accion(db, ajeno, id)).rejects.toMatchObject({
        codigo: "NO_ENCONTRADO",
      });
      expect(await estadoDe(id)).toBe(estado);
    },
  );
});
