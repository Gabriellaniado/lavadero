import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearPedidoAction } from "@/app/(app)/pedidos/nuevo/actions";
import { iniciarSesion } from "@/app/login/actions";
import {
  obtenerPagosDePedido,
  obtenerPedidoDetalle,
  obtenerTienePagosVigentes,
} from "@/components/detalle/datos";
import {
  cancelarAction,
  entregarAction,
  marcarListoAction,
} from "@/components/detalle/estado/actions";
import {
  anularPagoAction,
  registrarPagoAction,
} from "@/components/detalle/pagos/actions";
import { cerrarSesion } from "@/components/salir/actions";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { ErrorDominio } from "@/lib/errors";
import { anularPago, registrarPago } from "@/lib/pagos";
import { crearPedido } from "@/lib/pedidos/crear";
import { cancelar, entregar, marcarListo } from "@/lib/pedidos/estado";
import { getSession, requireLavaderoId } from "@/lib/session";
import { crearSesion, revocarSesion } from "@/lib/sesiones";
import { fakeDb } from "../helpers/fakeDb";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("@/lib/sesiones", () => ({ crearSesion: vi.fn(), revocarSesion: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  getSession: vi.fn(),
  requireLavaderoId: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ autenticar: vi.fn() }));
vi.mock("@/lib/intentos-login", () => ({ registrarIntento: vi.fn(async () => true), registrarExito: vi.fn() }));
vi.mock("@/lib/pagos", () => ({ anularPago: vi.fn(), registrarPago: vi.fn() }));
vi.mock("@/lib/pedidos/crear", () => ({
  crearPedido: vi.fn(),
}));
vi.mock("@/lib/pedidos/estado", () => ({
  cancelar: vi.fn(),
  entregar: vi.fn(),
  marcarListo: vi.fn(),
}));

const db = {} as ReturnType<typeof getDb>;
const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
};
const revalidadas = () => vi.mocked(revalidatePath).mock.calls.map((c) => c[0]);
const delPedido5 = ["/pedidos/5", "/pedidos/5/pagos", "/pedidos", "/caja"];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getDb).mockReturnValue(db);
  vi.mocked(requireLavaderoId).mockResolvedValue(1);
  vi.mocked(headers).mockResolvedValue(new Headers() as never);
});

describe.each([
  ["marcarListoAction", marcarListoAction, marcarListo],
  ["entregarAction", entregarAction, entregar],
  ["cancelarAction", cancelarAction, cancelar],
])("%s", (_nombre, action, operacion) => {
  it("ejecuta con el lavadero de la sesión y revalida", async () => {
    expect(await action(5)).toEqual({ ok: true });
    expect(operacion).toHaveBeenCalledWith(db, 1, 5);
    expect(revalidadas()).toEqual(delPedido5);
  });

  it.each([0, -1, 1.5, NaN])("id %s: DATOS_INVALIDOS sin tocar nada", async (id) => {
    expect(await action(id)).toMatchObject({ ok: false, codigo: "DATOS_INVALIDOS" });
    expect(operacion).not.toHaveBeenCalled();
  });

  it.each(["NO_ENCONTRADO", "TRANSICION_INVALIDA"] as const)("%s se devuelve como resultado y no revalida", async (codigo) => {
    vi.mocked(operacion).mockRejectedValue(new ErrorDominio(codigo));
    expect(await action(5)).toEqual({ ok: false, codigo, mensaje: new ErrorDominio(codigo).message });
    expect(revalidadas()).toEqual([]);
  });

  it("un error inesperado se propaga", async () => {
    vi.mocked(operacion).mockRejectedValue(new Error("conexión"));
    await expect(action(5)).rejects.toThrow("conexión");
  });

  it("sin sesión no ejecuta", async () => {
    vi.mocked(requireLavaderoId).mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(action(5)).rejects.toThrow("REDIRECT:/login");
    expect(operacion).not.toHaveBeenCalled();
  });
});

describe("registrarPagoAction", () => {
  it.each(["3000", "3.000", "$3.000"])("parsea %j y registra", async (monto) => {
    expect(await registrarPagoAction(5, { monto, medio: "tarjeta" })).toEqual({ ok: true });
    expect(registrarPago).toHaveBeenCalledWith(db, 1, 5, { monto: 3000, medio: "tarjeta" });
    expect(revalidadas()).toEqual(delPedido5);
  });

  it.each(["", "0", "abc", "1,5"])("monto %j: DATOS_INVALIDOS sin registrar", async (monto) => {
    expect(await registrarPagoAction(5, { monto, medio: "efectivo" })).toMatchObject({ codigo: "DATOS_INVALIDOS" });
    expect(registrarPago).not.toHaveBeenCalled();
  });

  it("error de dominio se devuelve y no revalida", async () => {
    vi.mocked(registrarPago).mockRejectedValue(new ErrorDominio("SUPERA_SALDO"));
    expect(await registrarPagoAction(5, { monto: "3000", medio: "efectivo" })).toMatchObject({ ok: false, codigo: "SUPERA_SALDO" });
    expect(revalidadas()).toEqual([]);
  });

  it("error inesperado se propaga", async () => {
    vi.mocked(registrarPago).mockRejectedValue(new Error("conexión"));
    await expect(registrarPagoAction(5, { monto: "1", medio: "efectivo" })).rejects.toThrow("conexión");
  });
});

describe("anularPagoAction", () => {
  it("anula con el lavadero de la sesión y revalida", async () => {
    expect(await anularPagoAction(5, 9)).toEqual({ ok: true });
    expect(anularPago).toHaveBeenCalledWith(db, 1, 9, { pedidoId: 5 });
    expect(revalidadas()).toEqual(delPedido5);
  });

  it.each(["NO_ENCONTRADO", "YA_ANULADO"] as const)("%s se devuelve y no revalida", async (codigo) => {
    vi.mocked(anularPago).mockRejectedValue(new ErrorDominio(codigo));
    expect(await anularPagoAction(5, 9)).toMatchObject({ ok: false, codigo });
    expect(revalidadas()).toEqual([]);
  });

  it("error inesperado se propaga", async () => {
    vi.mocked(anularPago).mockRejectedValue(new Error("conexión"));
    await expect(anularPagoAction(5, 9)).rejects.toThrow("conexión");
  });
});

describe("crearPedidoAction", () => {
  const datos = { nombre: "Ana", telefono: "1123456789", total: "5.000" };
  const crear = (campos: Record<string, string>) => crearPedidoAction(null, form(campos));

  beforeEach(() => {
    vi.mocked(crearPedido).mockResolvedValue({ id: 77, numero: 4 });
  });

  const nombreMsj = "Escribí el nombre del cliente.";
  const telefonoMsj = "Revisá el teléfono, por ejemplo 11 2345-6789.";
  const totalMsj = "Escribí el total sólo con números, por ejemplo 5.000.";
  const seniaMsj = "Escribí la seña sólo con números, por ejemplo 3.000.";

  it.each<[string, Record<string, string>, string, string]>([
    ["formulario vacío", {}, "nombre", nombreMsj],
    ["nombre en blanco", { ...datos, nombre: "   " }, "nombre", nombreMsj],
    ["teléfono corto", { ...datos, telefono: "123" }, "telefono", telefonoMsj],
    ["teléfono con letras", { ...datos, telefono: "abc" }, "telefono", telefonoMsj],
    ["total vacío", { ...datos, total: "" }, "total", totalMsj],
    ["total inválido", { ...datos, total: "abc" }, "total", totalMsj],
    ["total cero", { ...datos, total: "0" }, "total", totalMsj],
    ["nombre y total mal: primero el nombre", { ...datos, nombre: "", total: "abc" }, "nombre", nombreMsj],
  ])("%s: error en %s sin crear", async (_caso, campos, campo, mensaje) => {
    expect(await crear(campos)).toEqual({ ok: false, codigo: "DATOS_INVALIDOS", campo, mensaje });
    expect(crearPedido).not.toHaveBeenCalled();
    expect(revalidadas()).toEqual([]);
  });

  it("sin teléfono crea, revalida y redirige a guardado", async () => {
    await expect(crear({ nombre: "Ana", total: "5.000" })).rejects.toThrow("REDIRECT:/pedidos/77/guardado");
    expect(crearPedido).toHaveBeenCalledWith(db, 1, { nombre: "Ana", telefono: "", total: 5000 });
    expect(revalidadas()).toEqual(["/pedidos", "/caja"]);
  });

  it.each(["Ana", "Juan"])("con teléfono crea directamente a nombre de %s, sin verificar de quién es", async (nombre) => {
    await expect(crear({ ...datos, nombre })).rejects.toThrow("REDIRECT:/pedidos/77/guardado");
    expect(crearPedido).toHaveBeenCalledWith(db, 1, { nombre, telefono: "1123456789", total: 5000 });
  });

  it.each([
    ["3.000", "efectivo", 3000],
    ["$2.500", "transferencia", 2500],
    ["5000", "tarjeta", 5000],
  ])("seña %j en %s se pasa a crearPedido", async (senia, medio, monto) => {
    await expect(crear({ ...datos, senia, medio })).rejects.toThrow("REDIRECT:/pedidos/77/guardado");
    expect(crearPedido).toHaveBeenCalledWith(db, 1, { nombre: "Ana", telefono: "1123456789", total: 5000, senia: { monto, medio } });
    expect(revalidadas()).toEqual(["/pedidos", "/caja"]);
  });

  it.each<[string, Record<string, string>]>([
    ["vacía", { senia: "" }],
    ["en blanco", { senia: "   " }],
    ["vacía con un medio colgado", { senia: "", medio: "efectivo" }],
  ])("seña %s: crea sin seña", async (_caso, campos) => {
    await expect(crear({ ...datos, ...campos })).rejects.toThrow("REDIRECT:/pedidos/77/guardado");
    expect(vi.mocked(crearPedido).mock.calls[0][2]).not.toHaveProperty("senia.monto");
  });

  it.each<[string, Record<string, string>, string, string]>([
    ["no numérica", { senia: "abc", medio: "efectivo" }, "senia", seniaMsj],
    ["cero", { senia: "0", medio: "efectivo" }, "senia", seniaMsj],
    ["negativa", { senia: "-100", medio: "efectivo" }, "senia", seniaMsj],
    ["con decimales", { senia: "1,5", medio: "efectivo" }, "senia", seniaMsj],
    ["sin medio", { senia: "3.000" }, "medio", "Elegí cómo te pagó."],
  ])("seña %s: error en %s sin crear", async (_caso, campos, campo, mensaje) => {
    expect(await crear({ ...datos, ...campos }).catch((e: unknown) => String(e))).toEqual({ ok: false, codigo: "DATOS_INVALIDOS", campo, mensaje });
    expect(crearPedido).not.toHaveBeenCalled();
    expect(revalidadas()).toEqual([]);
  });

  it("seña con un medio inválido: DATOS_INVALIDOS", async () => {
    // Puede rechazarla la action o crearPedido: no se fija la capa.
    vi.mocked(crearPedido).mockRejectedValue(new ErrorDominio("DATOS_INVALIDOS"));
    expect(await crear({ ...datos, senia: "3.000", medio: "cheque" })).toMatchObject({ ok: false, codigo: "DATOS_INVALIDOS" });
    expect(revalidadas()).toEqual([]);
  });

  it("seña mayor al total: SUPERA_SALDO se devuelve y no revalida", async () => {
    vi.mocked(crearPedido).mockRejectedValue(new ErrorDominio("SUPERA_SALDO"));
    expect(await crear({ ...datos, senia: "6.000", medio: "efectivo" })).toMatchObject({ ok: false, codigo: "SUPERA_SALDO" });
    expect(crearPedido).toHaveBeenCalledOnce();
    expect(revalidadas()).toEqual([]);
  });

  it("error de dominio se devuelve y no revalida", async () => {
    vi.mocked(crearPedido).mockRejectedValue(new ErrorDominio("DATOS_INVALIDOS"));
    expect(await crear(datos)).toMatchObject({ ok: false, codigo: "DATOS_INVALIDOS" });
    expect(revalidadas()).toEqual([]);
  });

  it("error inesperado se propaga", async () => {
    vi.mocked(crearPedido).mockRejectedValue(new Error("conexión"));
    await expect(crear(datos)).rejects.toThrow("conexión");
  });
});

describe("iniciarSesion", () => {
  it.each<[Record<string, string>]>([
    [{}],
    [{ usuario: "   ", password: "x" }],
    [{ usuario: "ana" }],
  ])("%j pide usuario y contraseña sin autenticar", async (campos) => {
    expect(await iniciarSesion(null, form(campos))).toEqual({ error: "Ingresá tu usuario y contraseña." });
    expect(autenticar).not.toHaveBeenCalled();
  });

  it("credenciales incorrectas: error y sin sesión", async () => {
    vi.mocked(autenticar).mockResolvedValue(null);
    expect(await iniciarSesion(null, form({ usuario: "ana", password: "mal" }))).toEqual({ error: "Usuario o contraseña incorrectos." });
    expect(getSession).not.toHaveBeenCalled();
  });

  it("credenciales correctas: guarda el lavadero en la sesión y redirige", async () => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 8 });
    vi.mocked(crearSesion).mockResolvedValue("sesion-nueva");
    const session = { lavaderoId: undefined as number | undefined, sesionId: undefined as string | undefined, save: vi.fn() };
    vi.mocked(getSession).mockResolvedValue(session as never);
    await expect(iniciarSesion(null, form({ usuario: "ana", password: "bien" }))).rejects.toThrow("REDIRECT:/pedidos");
    expect(crearSesion).toHaveBeenCalledExactlyOnceWith(db, 8, expect.any(Date));
    expect(session.lavaderoId).toBe(8);
    expect(session.sesionId).toBe("sesion-nueva");
    expect(session.save).toHaveBeenCalledOnce();
  });
});

describe("cerrarSesion", () => {
  it("revoca la sesión antes de destruir la cookie y redirige a /login", async () => {
    const destroy = vi.fn();
    vi.mocked(getSession).mockResolvedValue({ lavaderoId: 1, sesionId: "s1", destroy } as never);
    await expect(cerrarSesion()).rejects.toThrow("REDIRECT:/login");
    expect(revocarSesion).toHaveBeenCalledExactlyOnceWith(db, "s1");
    expect(destroy).toHaveBeenCalledOnce();
    expect(vi.mocked(revocarSesion).mock.invocationCallOrder[0]).toBeLessThan(
      destroy.mock.invocationCallOrder[0],
    );
  });

  it("cookie sin sesionId: no revoca nada, destruye y redirige", async () => {
    const destroy = vi.fn();
    vi.mocked(getSession).mockResolvedValue({ lavaderoId: 1, destroy } as never);
    await expect(cerrarSesion()).rejects.toThrow("REDIRECT:/login");
    expect(revocarSesion).not.toHaveBeenCalled();
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("si la revocación falla, el error se propaga y la cookie no se destruye", async () => {
    const destroy = vi.fn();
    vi.mocked(getSession).mockResolvedValue({ sesionId: "s1", destroy } as never);
    vi.mocked(revocarSesion).mockRejectedValue(new Error("conexión"));
    await expect(cerrarSesion()).rejects.toThrow("conexión");
    expect(destroy).not.toHaveBeenCalled();
  });
});

describe("datos del detalle (consultas)", () => {
  it("obtenerPedidoDetalle filtra por id y lavadero", async () => {
    const f = fakeDb([[{ id: 5 }]]);
    vi.mocked(getDb).mockReturnValue(f.db);
    expect(await obtenerPedidoDetalle(1, 5)).toEqual({ id: 5 });
    expect(f.where(0).params).toEqual([5, 1]);
    expect(f.llamadas[0].metodos.select[0]).toHaveProperty("createdAt");
  });

  it("obtenerPedidoDetalle sin fila da null", async () => {
    vi.mocked(getDb).mockReturnValue(fakeDb([[]]).db);
    expect(await obtenerPedidoDetalle(1, 5)).toBeNull();
  });

  it.each([
    [[{ id: 9 }], true],
    [[], false],
  ])("obtenerTienePagosVigentes con %j → %s", async (filas, esperado) => {
    const f = fakeDb([filas]);
    vi.mocked(getDb).mockReturnValue(f.db);
    expect(await obtenerTienePagosVigentes(1, 5)).toBe(esperado);
    expect(f.where(0).sql).toContain('"anulado_at" is null');
  });

  it("obtenerPagosDePedido incluye los anulados y filtra por lavadero", async () => {
    const filas = [{ id: 1 }, { id: 2 }];
    const f = fakeDb([filas]);
    vi.mocked(getDb).mockReturnValue(f.db);
    expect(await obtenerPagosDePedido(1, 5)).toEqual(filas);
    expect(f.where(0).params).toEqual([5, 1]);
    expect(f.where(0).sql).not.toContain("anulado_at");
  });
});
