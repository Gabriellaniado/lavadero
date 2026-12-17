import { getIronSession } from "iron-session";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { config, proxy } from "@/proxy";

vi.mock("iron-session", () => ({ getIronSession: vi.fn() }));

function pedir(path: string, lavaderoId?: number) {
  vi.mocked(getIronSession).mockResolvedValue({ lavaderoId } as never);
  return proxy(new NextRequest(`http://localhost${path}`));
}

describe("proxy", () => {
  it.each(["/", "/pedidos", "/pedidos/5/cobrar", "/caja", "/loginx"])(
    "sin sesión, %s redirige a /login",
    async (path) => {
      const r = await pedir(path);
      expect(r.status).toBe(307);
      expect(r.headers.get("location")).toBe("http://localhost/login");
    },
  );

  it.each(["/login", "/login/algo"])("sin sesión, %s pasa", async (path) => {
    const r = await pedir(path);
    expect(r.headers.get("x-middleware-next")).toBe("1");
    expect(r.headers.get("location")).toBeNull();
  });

  it.each(["/login", "/login/algo"])("con sesión, %s redirige a /pedidos", async (path) => {
    const r = await pedir(path, 1);
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("http://localhost/pedidos");
  });

  it.each(["/pedidos", "/caja", "/sesion-vencida"])("con sesión, %s pasa", async (path) => {
    const r = await pedir(path, 1);
    expect(r.headers.get("x-middleware-next")).toBe("1");
  });

  it.each([
    ["/pedidos", true], ["/login", true], ["/caja", true],
    ["/_next/static/a.js", false], ["/_next/image", false],
    ["/manifest.webmanifest", false], ["/icon-192.svg", false], ["/favicon.ico", false],
  ])("matcher: %s → %s", (path, aplica) => {
    expect(new RegExp(`^${config.matcher[0]}$`).test(path)).toBe(aplica);
  });
});
