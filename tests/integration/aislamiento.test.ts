import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CobrarPage from "@/app/(app)/pedidos/[id]/cobrar/page";
import GuardadoPage from "@/app/(app)/pedidos/[id]/guardado/page";
import DetallePage from "@/app/(app)/pedidos/[id]/page";
import PagosPage from "@/app/(app)/pedidos/[id]/pagos/page";
import {
  cancelarAction,
  entregarAction,
  marcarListoAction,
} from "@/components/detalle/estado/actions";
import {
  anularPagoAction,
  registrarPagoAction,
} from "@/components/detalle/pagos/actions";
import { type Db, getDb } from "@/db/client";
import { type Estado, pagos, pedidos } from "@/db/schema";
import { requireLavaderoId } from "@/lib/session";
import {
  crearDbDeTest,
  crearLavadero,
  crearPagoDeTest,
  crearPedidoDeTest,
} from "@/tests/helpers/db";

vi.mock("@/db/client", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/session", () => ({ requireLavaderoId: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

let db: Db;
let propio: number;
let ajeno: number;

beforeEach(async () => {
  db = await crearDbDeTest();
  vi.mocked(getDb).mockReturnValue(db);
  ({ id: propio } = await crearLavadero(db));
  ({ id: ajeno } = await crearLavadero(db));
  vi.mocked(requireLavaderoId).mockResolvedValue(propio);
});

const props = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
const pedido = (lavaderoId: number, estado: Estado = "recibido") =>
  crearPedidoDeTest(db, lavaderoId, { total: 5000, estado });
const estadoDe = async (id: number) =>
  (await db.select().from(pedidos).where(eq(pedidos.id, id)))[0].estado;

describe("páginas: pedido de otro lavadero o inexistente → 404", () => {
  describe.each([
    ["detalle", DetallePage],
    ["cobrar", CobrarPage],
    ["pagos", PagosPage],
    ["guardado", GuardadoPage],
  ])("%s", (_nombre, Page) => {
    it("de otro lavadero", async () => {
      const { id } = await pedido(ajeno);
      await expect(Page(props(id))).rejects.toThrow("NOT_FOUND");
    });

    it("inexistente", async () => {
      await expect(Page(props(999999))).rejects.toThrow("NOT_FOUND");
    });
  });
});

describe("/cobrar", () => {
  it("cancelado redirige al pedido", async () => {
    const { id } = await pedido(propio, "cancelado");
    await expect(CobrarPage(props(id))).rejects.toThrow(`REDIRECT:/pedidos/${id}`);
  });

  it("sin saldo redirige al pedido", async () => {
    const { id } = await pedido(propio, "listo");
    await crearPagoDeTest(db, propio, id, { monto: 5000 });
    await expect(CobrarPage(props(id))).rejects.toThrow(`REDIRECT:/pedidos/${id}`);
  });

  it("con el pago anulado vuelve a haber saldo y no redirige", async () => {
    const { id } = await pedido(propio, "listo");
    await crearPagoDeTest(db, propio, id, { monto: 5000, anuladoAt: new Date() });
    await expect(CobrarPage(props(id))).resolves.toBeTruthy();
  });
});

describe("server actions: aislamiento entre lavaderos", () => {
  it.each<[string, Estado, typeof marcarListoAction]>([
    ["marcarListoAction", "recibido", marcarListoAction],
    ["entregarAction", "listo", entregarAction],
    ["cancelarAction", "recibido", cancelarAction],
  ])("%s sobre un pedido ajeno: NO_ENCONTRADO y no lo cambia", async (_n, estado, action) => {
    const { id } = await pedido(ajeno, estado);
    expect(await action(id)).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(await estadoDe(id)).toBe(estado);
  });

  it("registrarPagoAction sobre un pedido ajeno: NO_ENCONTRADO y no inserta", async () => {
    const { id } = await pedido(ajeno);
    expect(await registrarPagoAction(id, { monto: "1000", medio: "efectivo" })).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    expect(await db.select().from(pagos)).toEqual([]);
  });

  it("anularPagoAction sobre un pago ajeno: NO_ENCONTRADO y sigue vigente", async () => {
    const { id } = await pedido(ajeno);
    const pago = await crearPagoDeTest(db, ajeno, id, { monto: 1000 });
    expect(await anularPagoAction(id, pago.id)).toMatchObject({ ok: false, codigo: "NO_ENCONTRADO" });
    const [fila] = await db.select().from(pagos).where(eq(pagos.id, pago.id));
    expect(fila.anuladoAt).toBeNull();
  });
});
