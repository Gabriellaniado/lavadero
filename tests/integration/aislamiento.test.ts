import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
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
import { crearDbDeTest, crearLavadero, crearPagoDeTest, crearPedidoDeTest } from "@/tests/helpers/db";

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
let idAjenoLavadero: number;
let idAjeno: number;

beforeAll(async () => {
  db = await crearDbDeTest();
  vi.mocked(getDb).mockReturnValue(db);
  const propio = await crearLavadero(db);
  const ajeno = await crearLavadero(db);
  vi.mocked(requireLavaderoId).mockResolvedValue(propio.id);
  idAjenoLavadero = ajeno.id;
  ({ id: idAjeno } = await crearPedidoDeTest(db, ajeno.id, { total: 5000 }));
});

it.each([
  ["detalle", DetallePage],
  ["cobrar", CobrarPage],
  ["pagos", PagosPage],
  ["guardado", GuardadoPage],
])("la página %s de un pedido de otro lavadero da 404", async (_nombre, Page) => {
  await expect(Page({ params: Promise.resolve({ id: String(idAjeno) }) })).rejects.toThrow("NOT_FOUND");
});

// Ninguna debe escribir: comparten la base.
describe("server actions sobre datos de otro lavadero", () => {
  const noEncontrado = { ok: false, codigo: "NO_ENCONTRADO" };

  it.each<[string, Estado, typeof marcarListoAction]>([
    ["marcarListoAction", "recibido", marcarListoAction],
    ["entregarAction", "listo", entregarAction],
    ["cancelarAction", "recibido", cancelarAction],
  ])("%s no cambia el pedido", async (_n, estado, action) => {
    await db.update(pedidos).set({ estado }).where(eq(pedidos.id, idAjeno));
    expect(await action(idAjeno)).toMatchObject(noEncontrado);
    const [fila] = await db.select().from(pedidos).where(eq(pedidos.id, idAjeno));
    expect(fila.estado).toBe(estado);
  });

  it("registrarPagoAction no inserta", async () => {
    expect(await registrarPagoAction(idAjeno, { monto: "1000", medio: "efectivo" })).toMatchObject(noEncontrado);
    expect(await db.select().from(pagos)).toEqual([]);
  });

  it("anularPagoAction no anula", async () => {
    const pago = await crearPagoDeTest(db, idAjenoLavadero, idAjeno, { monto: 1000 });
    expect(await anularPagoAction(idAjeno, pago.id)).toMatchObject(noEncontrado);
    const [fila] = await db.select().from(pagos).where(eq(pagos.id, pago.id));
    expect(fila.anuladoAt).toBeNull();
  });
});
