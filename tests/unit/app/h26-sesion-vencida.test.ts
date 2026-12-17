import { getIronSession } from "iron-session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/sesion-vencida/route";
import { getDb } from "@/db/client";
import { sesionVigente } from "@/lib/sesiones";

vi.mock("iron-session", () => ({ getIronSession: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/sesiones", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/sesiones")>()),
  sesionVigente: vi.fn(),
}));

const db = {} as ReturnType<typeof getDb>;
const destroy = vi.fn();

/** Destino del redirect, sea por `redirect()` de next o por una Response. */
async function pedir(): Promise<string> {
  try {
    const r: Response = await (GET as (req: Request) => Promise<Response>)(
      new Request("http://localhost/sesion-vencida"),
    );
    return new URL(r.headers.get("location") ?? "", "http://localhost").pathname;
  } catch (e) {
    const m = /^REDIRECT:(.*)$/.exec((e as Error).message);
    if (!m) throw e;
    return m[1];
  }
}
const conCookie = (datos: object) =>
  vi.mocked(getIronSession).mockResolvedValue({ ...datos, destroy } as never);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getDb).mockReturnValue(db);
});

describe("GET /sesion-vencida", () => {
  it("con sesión vigente redirige a /pedidos y no la cierra", async () => {
    conCookie({ lavaderoId: 3, sesionId: "s1" });
    vi.mocked(sesionVigente).mockResolvedValue(true);
    expect(await pedir()).toBe("/pedidos");
    expect(sesionVigente).toHaveBeenCalledWith(db, "s1", 3, expect.any(Date));
    expect(destroy).not.toHaveBeenCalled();
  });

  it.each([
    ["revocada, vencida o de otro lavadero", { lavaderoId: 3, sesionId: "s1" }],
    ["sin sesionId", { lavaderoId: 3 }],
    ["sin lavaderoId", { sesionId: "s1" }],
    ["sin cookie", {}],
  ])("%s: borra la cookie y redirige a /login", async (_caso, datos) => {
    conCookie(datos);
    vi.mocked(sesionVigente).mockResolvedValue(false);
    expect(await pedir()).toBe("/login");
    expect(destroy).toHaveBeenCalledOnce();
  });
});
