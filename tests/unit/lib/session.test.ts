import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { getSession, requireLavaderoId, sessionOptions } from "@/lib/session";
import { DURACION_SESION_S, sesionVigente } from "@/lib/sesiones";

vi.mock("@/lib/sesiones", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/sesiones")>()),
  sesionVigente: vi.fn(),
}));

vi.mock("iron-session", () => ({ getIronSession: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("sesión", () => {
  it("getSession lee la sesión de las cookies del request", async () => {
    const store = { fake: true };
    const session = { lavaderoId: 3 };
    vi.mocked(cookies).mockResolvedValue(store as never);
    vi.mocked(getIronSession).mockResolvedValue(session as never);

    expect(await getSession()).toBe(session);
    const [recibido, opciones] = vi.mocked(getIronSession).mock.calls[0] as unknown[];
    expect(recibido).toBe(store);
    expect(opciones).toBe(sessionOptions);
  });

  it("la cookie dura lo mismo que la sesión", () => {
    expect(sessionOptions.ttl).toBe(DURACION_SESION_S);
  });

  it("requireLavaderoId devuelve el id si la sesión es vigente en la base", async () => {
    const db = {} as ReturnType<typeof getDb>;
    vi.mocked(getDb).mockReturnValue(db);
    vi.mocked(sesionVigente).mockResolvedValue(true);
    vi.mocked(getIronSession).mockResolvedValue({ lavaderoId: 3, sesionId: "s1" } as never);
    expect(await requireLavaderoId()).toBe(3);
    expect(sesionVigente).toHaveBeenCalledWith(db, "s1", 3, expect.any(Date));
  });

  it.each([
    ["revocada, vencida o de otro lavadero", { lavaderoId: 3, sesionId: "s1" }],
    ["sin sesionId", { lavaderoId: 3 }],
  ])("requireLavaderoId con cookie %s redirige a /sesion-vencida", async (_caso, s) => {
    vi.mocked(sesionVigente).mockResolvedValue(false);
    vi.mocked(getIronSession).mockResolvedValue(s as never);
    await expect(requireLavaderoId()).rejects.toThrow("REDIRECT:/sesion-vencida");
  });

  it.each([{}, { lavaderoId: 0 }])("requireLavaderoId con %j redirige a /login", async (s) => {
    vi.mocked(getIronSession).mockResolvedValue(s as never);
    await expect(requireLavaderoId()).rejects.toThrow("REDIRECT:/login");
  });
});

describe("cookieOptions.secure", () => {
  it.each([
    ["production", undefined, true],
    ["production", "false", false],
    ["development", undefined, false],
  ])("NODE_ENV=%s COOKIE_SECURE=%s → %s", async (nodeEnv, cookieSecure, esperado) => {
    vi.stubEnv("NODE_ENV", nodeEnv);
    vi.stubEnv("COOKIE_SECURE", cookieSecure);
    vi.resetModules();
    const mod = await import("@/lib/session");
    expect(mod.sessionOptions.cookieOptions).toMatchObject({
      secure: esperado,
      httpOnly: true,
      sameSite: "lax",
    });
  });
});
