import { headers } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarSesion } from "@/app/login/actions";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { registrarExito, registrarIntento } from "@/lib/intentos-login";
import { crearSesion } from "@/lib/sesiones";
import { getSession } from "@/lib/session";

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/session", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/auth", () => ({ autenticar: vi.fn() }));
vi.mock("@/lib/intentos-login", () => ({
  registrarIntento: vi.fn(),
  registrarExito: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/sesiones", () => ({ crearSesion: vi.fn() }));

const IP = "203.0.113.7";

const db = {} as ReturnType<typeof getDb>;
const entrar = (usuario = "demo", password = "secreta") => {
  const f = new FormData();
  f.set("usuario", usuario);
  f.set("password", password);
  return iniciarSesion(null, f);
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getDb).mockReturnValue(db);
  vi.mocked(registrarIntento).mockResolvedValue(true);
  vi.mocked(headers).mockResolvedValue(new Headers({ "x-real-ip": IP }) as never);
  vi.mocked(crearSesion).mockResolvedValue("s1");
  vi.mocked(getSession).mockResolvedValue({ save: vi.fn() } as never);
});

describe("iniciarSesion: límite de intentos", () => {
  it("registra el intento antes de autenticar", async () => {
    vi.mocked(autenticar).mockResolvedValue(null);
    await entrar();
    expect(registrarIntento).toHaveBeenCalledExactlyOnceWith(db, "demo", IP, expect.any(Date));
    expect(autenticar).toHaveBeenCalledOnce();
    expect(vi.mocked(registrarIntento).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(autenticar).mock.invocationCallOrder[0],
    );
  });

  it("bloqueado: devuelve el aviso, no autentica ni abre sesión", async () => {
    vi.mocked(registrarIntento).mockResolvedValue(false);
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    // Se captura un eventual redirect para que el fallo muestre qué devolvió.
    expect(await entrar().catch((e: unknown) => String(e))).toEqual({
      error: "Demasiados intentos. Probá de nuevo en 15 minutos.",
    });
    expect(autenticar).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it("credenciales malas: no limpia el contador", async () => {
    vi.mocked(autenticar).mockResolvedValue(null);
    expect(await entrar()).toEqual({ error: "Usuario o contraseña incorrectos." });
    expect(registrarIntento).toHaveBeenCalled();
    expect(registrarExito).not.toHaveBeenCalled();
    expect(crearSesion).not.toHaveBeenCalled();
  });

  it("login bueno: registra el éxito de usuario + IP y redirige", async () => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    await expect(entrar()).rejects.toThrow("REDIRECT:/pedidos");
    expect(registrarExito).toHaveBeenCalledExactlyOnceWith(db, "demo", IP);
  });

  it("login bueno: crea la sesión y la cookie lleva lavaderoId y sesionId", async () => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    const session = { save: vi.fn() };
    vi.mocked(getSession).mockResolvedValue(session as never);
    await expect(entrar()).rejects.toThrow("REDIRECT:/pedidos");
    expect(crearSesion).toHaveBeenCalledExactlyOnceWith(db, 1, expect.any(Date));
    expect(session).toMatchObject({ lavaderoId: 1, sesionId: "s1" });
    expect(session.save).toHaveBeenCalledOnce();
  });

  it.each([
    ["usuario vacío", "", "secreta"],
    ["usuario en blanco", "   ", "secreta"],
    ["contraseña vacía", "demo", ""],
  ])("%s: no cuenta intento", async (_caso, usuario, password) => {
    expect(await entrar(usuario, password)).toEqual({ error: "Ingresá tu usuario y contraseña." });
    expect(registrarIntento).not.toHaveBeenCalled();
  });

  it.each([
    ["usuario de 101 caracteres", "u".repeat(101), "secreta"],
    ["contraseña de 1025 caracteres", "demo", "p".repeat(1025)],
    ["usuario y contraseña pasados", "u".repeat(101), "p".repeat(1025)],
  ])("%s: rechaza sin contar intento, autenticar ni abrir sesión", async (_caso, usuario, password) => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    expect(await entrar(usuario, password).catch((e: unknown) => String(e))).toEqual({
      error: "Usuario o contraseña incorrectos.",
    });
    expect(registrarIntento).not.toHaveBeenCalled();
    expect(autenticar).not.toHaveBeenCalled();
    expect(getSession).not.toHaveBeenCalled();
  });

  it.each([
    ["usuario de exactamente 100 caracteres", "u".repeat(100), "secreta"],
    ["contraseña de exactamente 1024 caracteres", "demo", "p".repeat(1024)],
    ["ambos en el límite", "u".repeat(100), "p".repeat(1024)],
  ])("%s: sigue el flujo normal", async (_caso, usuario, password) => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    await expect(entrar(usuario, password)).rejects.toThrow("REDIRECT:/pedidos");
    expect(registrarIntento).toHaveBeenCalledExactlyOnceWith(db, usuario, IP, expect.any(Date));
    expect(autenticar).toHaveBeenCalledExactlyOnceWith(db, usuario, password);
    expect(getSession).toHaveBeenCalledOnce();
  });
});
