import { beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarSesion } from "@/app/login/actions";
import { getDb } from "@/db/client";
import { autenticar } from "@/lib/auth";
import { limpiarIntentos, registrarIntento } from "@/lib/intentos-login";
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
  limpiarIntentos: vi.fn(),
}));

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
  vi.mocked(getSession).mockResolvedValue({ save: vi.fn() } as never);
});

describe("iniciarSesion: límite de intentos", () => {
  it("registra el intento antes de autenticar", async () => {
    vi.mocked(autenticar).mockResolvedValue(null);
    await entrar();
    expect(registrarIntento).toHaveBeenCalledExactlyOnceWith(db, "demo", expect.any(Date));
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
    expect(limpiarIntentos).not.toHaveBeenCalled();
  });

  it("login bueno: limpia el contador y redirige", async () => {
    vi.mocked(autenticar).mockResolvedValue({ lavaderoId: 1 });
    await expect(entrar()).rejects.toThrow("REDIRECT:/pedidos");
    expect(limpiarIntentos).toHaveBeenCalledExactlyOnceWith(db, "demo");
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
    expect(registrarIntento).toHaveBeenCalledExactlyOnceWith(db, usuario, expect.any(Date));
    expect(autenticar).toHaveBeenCalledExactlyOnceWith(db, usuario, password);
    expect(getSession).toHaveBeenCalledOnce();
  });
});
