import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSession, requireLavaderoId, sessionOptions } from "@/lib/session";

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

  it("requireLavaderoId devuelve el id de la sesión", async () => {
    vi.mocked(getIronSession).mockResolvedValue({ lavaderoId: 3 } as never);
    expect(await requireLavaderoId()).toBe(3);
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
