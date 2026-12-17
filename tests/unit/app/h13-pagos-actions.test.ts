import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  anularPagoAction,
  registrarPagoAction,
} from "@/components/detalle/pagos/actions";
import { getDb } from "@/db/client";
import { mensajeDeError } from "@/lib/errors";
import { anularPago, registrarPago } from "@/lib/pagos";
import { requireLavaderoId } from "@/lib/session";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({ requireLavaderoId: vi.fn() }));
vi.mock("@/lib/pagos", () => ({ anularPago: vi.fn(), registrarPago: vi.fn() }));

const db = {} as ReturnType<typeof getDb>;
const invalido = {
  ok: false,
  codigo: "DATOS_INVALIDOS",
  mensaje: mensajeDeError("DATOS_INVALIDOS"),
};
const datos = { monto: "3000", medio: "efectivo" };
// Los argumentos de una server action llegan del cliente: pueden ser cualquier cosa.
const registrar = (pedidoId: unknown, d: unknown) =>
  registrarPagoAction(pedidoId as never, d as never).catch((e: unknown) => String(e));
const anular = (pedidoId: unknown, pagoId: unknown) =>
  anularPagoAction(pedidoId as never, pagoId as never).catch((e: unknown) => String(e));
const idsInvalidos = [0, -1, 1.5, NaN, 2147483648, "5", null];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getDb).mockReturnValue(db);
  vi.mocked(requireLavaderoId).mockResolvedValue(1);
});

function sinEfectos() {
  expect(registrarPago).not.toHaveBeenCalled();
  expect(anularPago).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
}

describe("registrarPagoAction: validación de argumentos", () => {
  it("sin sesión rechaza con el redirect aun con datos basura", async () => {
    vi.mocked(requireLavaderoId).mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(registrarPagoAction(null as never, null as never)).rejects.toThrow("REDIRECT:/login");
    sinEfectos();
  });

  it.each(idsInvalidos)("pedidoId inválido #%#: %s", async (id) => {
    expect(await registrar(id, datos)).toEqual(invalido);
    sinEfectos();
  });

  it.each<[string, unknown]>([
    ["datos null", null],
    ["datos undefined", undefined],
    ["datos string", "3000"],
    ["monto ausente", { medio: "efectivo" }],
    ["monto number", { monto: 3000, medio: "efectivo" }],
    ["monto null", { monto: null, medio: "efectivo" }],
    ["medio ausente", { monto: "3000" }],
    ["medio number", { monto: "3000", medio: 1 }],
    ["medio null", { monto: "3000", medio: null }],
  ])("%s", async (_caso, d) => {
    expect(await registrar(5, d)).toEqual(invalido);
    sinEfectos();
  });

  it.each([1, 2147483647])("pedidoId %i es válido", async (id) => {
    expect(await registrar(id, datos)).toEqual({ ok: true });
    expect(registrarPago).toHaveBeenCalledWith(db, 1, id, { monto: 3000, medio: "efectivo" });
  });
});

describe("anularPagoAction: validación de argumentos", () => {
  it("sin sesión rechaza con el redirect aun con ids basura", async () => {
    vi.mocked(requireLavaderoId).mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(anularPagoAction(null as never, "x" as never)).rejects.toThrow("REDIRECT:/login");
    sinEfectos();
  });

  it.each(idsInvalidos)("pedidoId inválido #%#: %s", async (id) => {
    expect(await anular(id, 9)).toEqual(invalido);
    sinEfectos();
  });

  it.each(idsInvalidos)("pagoId inválido #%#: %s", async (id) => {
    expect(await anular(5, id)).toEqual(invalido);
    sinEfectos();
  });

  it.each([
    [5, 9],
    [1, 2147483647],
    [2147483647, 1],
  ])("pasa el pedido %i a anularPago junto con el pago %i", async (pedidoId, pagoId) => {
    expect(await anular(pedidoId, pagoId)).toEqual({ ok: true });
    expect(anularPago).toHaveBeenCalledWith(db, 1, pagoId, { pedidoId });
  });
});
