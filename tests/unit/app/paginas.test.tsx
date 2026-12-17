// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CajaPage from "@/app/(app)/caja/page";
import CobrarPage from "@/app/(app)/pedidos/[id]/cobrar/page";
import GuardadoPage from "@/app/(app)/pedidos/[id]/guardado/page";
import DetallePage from "@/app/(app)/pedidos/[id]/page";
import PagosPage from "@/app/(app)/pedidos/[id]/pagos/page";
import NuevoPage from "@/app/(app)/pedidos/nuevo/page";
import PedidosPage from "@/app/(app)/pedidos/page";
import RootLayout, { metadata } from "@/app/layout";
import manifest from "@/app/manifest";
import HomePage from "@/app/page";
import {
  obtenerPagosDePedido,
  obtenerPedidoDetalle,
  obtenerTienePagosVigentes,
  type PedidoDetalle,
} from "@/components/detalle/datos";
import { getDb } from "@/db/client";
import { cajaDelDia } from "@/lib/caja";
import { ErrorDominio } from "@/lib/errors";
import { contarPedidosPorEstado, listarPedidos } from "@/lib/pedidos/buscar";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("next/link", () => ({
  default: (props: ComponentProps<"a">) => <a {...props} />,
}));
vi.mock("@/lib/session", () => ({ requireLavaderoId: vi.fn() }));
vi.mock("@/lib/saldo", () => ({ saldoDePedido: vi.fn() }));
vi.mock("@/lib/caja", () => ({ cajaDelDia: vi.fn() }));
vi.mock("@/lib/pedidos/buscar", () => ({ contarPedidosPorEstado: vi.fn(), listarPedidos: vi.fn() }));
vi.mock("@/components/detalle/datos", async (original) => ({
  ...(await original<typeof import("@/components/detalle/datos")>()),
  obtenerPagosDePedido: vi.fn(),
  obtenerPedidoDetalle: vi.fn(),
  obtenerTienePagosVigentes: vi.fn(),
}));
// Los hijos tienen sus propios tests; acá se verifica qué les pasa cada página.
vi.mock("@/components/detalle/estado/ControlesEstado", () => ({
  ControlesEstado: (p: object) => <output data-testid="controles">{JSON.stringify(p)}</output>,
}));
vi.mock("@/components/detalle/pagos/FormularioPago", () => ({
  FormularioPago: (p: object) => <output data-testid="form-pago">{JSON.stringify(p)}</output>,
}));
vi.mock("@/components/detalle/pagos/SeccionPagos", () => ({
  SeccionPagos: (p: object) => <output data-testid="pagos">{JSON.stringify(p)}</output>,
}));
vi.mock("@/app/(app)/caja/SelectorFecha", () => ({
  SelectorFecha: (p: object) => <output data-testid="selector">{JSON.stringify(p)}</output>,
}));
vi.mock("@/app/(app)/pedidos/nuevo/FormularioNuevoPedido", () => ({
  FormularioNuevoPedido: () => <output>formulario nuevo</output>,
}));
vi.mock("@/components/lista/BuscadorPedidos", () => ({
  BuscadorPedidos: (p: object) => <output data-testid="buscador">{JSON.stringify(p)}</output>,
}));
vi.mock("@/components/lista/PestanasEstado", () => ({
  PestanasEstado: (p: object) => <output data-testid="pestanas">{JSON.stringify(p)}</output>,
}));
vi.mock("@/components/lista/ListaPedidos", () => ({
  ListaPedidos: (p: object) => <output data-testid="lista">{JSON.stringify(p)}</output>,
}));

const props = (id: string) => ({ params: Promise.resolve({ id }) });
const recibio = (testId: string) => JSON.parse(screen.getByTestId(testId).textContent!);
const detalle = (p: Partial<PedidoDetalle> = {}): PedidoDetalle => ({
  id: 5,
  numero: 12,
  total: 8000,
  estado: "listo",
  clienteNombre: "Ana",
  clienteTelefono: "5491123456789",
  lavaderoNombre: "Espuma",
  ...p,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireLavaderoId).mockResolvedValue(1);
  vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle());
  vi.mocked(obtenerTienePagosVigentes).mockResolvedValue(false);
  vi.mocked(obtenerPagosDePedido).mockResolvedValue([]);
  vi.mocked(saldoDePedido).mockResolvedValue(5000);
  vi.mocked(listarPedidos).mockResolvedValue([]);
  vi.mocked(contarPedidosPorEstado).mockResolvedValue({ recibido: 4, listo: 3, entregado: 5, cancelado: 2 });
});

describe("guards de sesión", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["/pedidos", () => PedidosPage({ searchParams: Promise.resolve({}) })],
    ["/pedidos/nuevo", () => NuevoPage()],
    ["/pedidos/5", () => DetallePage(props("5"))],
    ["/pedidos/5/cobrar", () => CobrarPage(props("5"))],
    ["/pedidos/5/pagos", () => PagosPage(props("5"))],
    ["/pedidos/5/guardado", () => GuardadoPage(props("5"))],
    ["/caja", () => CajaPage({ searchParams: Promise.resolve({}) })],
  ])("%s sin sesión redirige antes de leer datos", async (_ruta, abrir) => {
    vi.mocked(requireLavaderoId).mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(abrir()).rejects.toThrow("REDIRECT:/login");
    for (const lectura of [getDb, obtenerPedidoDetalle, listarPedidos, contarPedidosPorEstado, cajaDelDia, saldoDePedido]) {
      expect(lectura).not.toHaveBeenCalled();
    }
  });
});

describe.each([
  ["detalle", DetallePage],
  ["cobrar", CobrarPage],
  ["pagos", PagosPage],
])("404 en %s", (_nombre, Page) => {
  it.each(["abc", "0", "-1", "1.5", "2147483648"])("id %j", async (id) => {
    await expect(Page(props(id))).rejects.toThrow("NOT_FOUND");
    expect(obtenerPedidoDetalle).not.toHaveBeenCalled();
  });

  it("pedido inexistente o de otro lavadero", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(null);
    await expect(Page(props("5"))).rejects.toThrow("NOT_FOUND");
    expect(obtenerPedidoDetalle).toHaveBeenCalledWith(1, 5);
  });
});

describe("detalle del pedido", () => {
  const abrir = async (p: Partial<PedidoDetalle> = {}, saldo = 5000) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle(p));
    vi.mocked(saldoDePedido).mockResolvedValue(saldo);
    return render(await DetallePage(props("5")));
  };

  it("barra con número y Volver a la lista, y el nombre del cliente", async () => {
    await abrir();
    screen.getByText("Pedido 12");
    expect(screen.getByRole("link", { name: "Volver" }).getAttribute("href")).toBe("/pedidos");
    screen.getByRole("heading", { name: "Ana" });
  });

  it("con saldo parcial muestra lo que falta y el total", async () => {
    await abrir();
    const s = screen.getByRole("region", { name: "Saldo del pedido" }).textContent;
    expect(s).toContain("Falta cobrar");
    expect(s).toContain("$5.000");
    expect(s).toContain("Total $8.000");
  });

  it("sin pagos todavía no repite el total", async () => {
    await abrir({}, 8000);
    expect(screen.getByRole("region", { name: "Saldo del pedido" }).textContent).not.toContain("Total");
  });

  it("sin saldo dice Está pago", async () => {
    await abrir({}, 0);
    expect(screen.getByRole("region", { name: "Saldo del pedido" }).textContent).toBe("Está pago");
  });

  it("cancelado no muestra saldo", async () => {
    await abrir({ estado: "cancelado" });
    expect(screen.queryByRole("region", { name: "Saldo del pedido" })).toBeNull();
    screen.getByText("Este pedido se canceló");
  });

  it("pasa a los controles estado, saldo, pagos vigentes y el link de aviso", async () => {
    vi.mocked(obtenerTienePagosVigentes).mockResolvedValue(true);
    await abrir();
    expect(obtenerTienePagosVigentes).toHaveBeenCalledWith(1, 5);
    expect(recibio("controles")).toEqual({
      pedidoId: 5,
      estado: "listo",
      saldo: 5000,
      tienePagosVigentes: true,
      avisoHref: expect.stringMatching(/^https:\/\/wa\.me\/5491123456789\?text=/),
    });
  });

  it.each(["recibido", "entregado", "cancelado"] as const)("%s no arma link de aviso", async (estado) => {
    await abrir({ estado });
    expect(recibio("controles").avisoHref).toBeNull();
  });
});

describe("cobrar", () => {
  it("cancelado redirige al pedido", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ estado: "cancelado" }));
    await expect(CobrarPage(props("5"))).rejects.toThrow("REDIRECT:/pedidos/5");
  });

  it.each([0, -100])("saldo %i redirige al pedido", async (saldo) => {
    vi.mocked(saldoDePedido).mockResolvedValue(saldo);
    await expect(CobrarPage(props("5"))).rejects.toThrow("REDIRECT:/pedidos/5");
  });

  it.each(["recibido", "listo", "entregado"] as const)("%s con saldo muestra el formulario", async (estado) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ estado }));
    render(await CobrarPage(props("5")));
    expect(recibio("form-pago")).toEqual({ pedidoId: 5, saldo: 5000 });
    expect(screen.getByRole("link", { name: "Volver" }).getAttribute("href")).toBe("/pedidos/5");
    screen.getByText("$5.000");
  });
});

describe("pagos", () => {
  it("lista los pagos del pedido con Volver al pedido", async () => {
    render(await PagosPage(props("5")));
    expect(obtenerPagosDePedido).toHaveBeenCalledWith(1, 5);
    expect(recibio("pagos")).toEqual({ pedidoId: 5, pagos: [] });
    expect(screen.getByRole("link", { name: "Volver" }).getAttribute("href")).toBe("/pedidos/5");
    screen.getByText("Ana");
  });
});

describe("guardado", () => {
  it.each(["abc", "0", "1.5", "2147483648"])("id %j da 404 sin consultar", async (id) => {
    await expect(GuardadoPage(props(id))).rejects.toThrow("NOT_FOUND");
    expect(getDb).not.toHaveBeenCalled();
  });

  it("busca por id y lavadero de la sesión; si no está, 404", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(null);
    await expect(GuardadoPage(props("5"))).rejects.toThrow("NOT_FOUND");
    expect(obtenerPedidoDetalle).toHaveBeenCalledWith(1, 5);
  });

  it("muestra el número para la bolsa y los dos caminos", async () => {
    render(await GuardadoPage(props("5")));
    expect(screen.getByTestId("numero-bolsa").textContent).toBe("12");
    expect(screen.getByRole("link", { name: "Ver el pedido" }).getAttribute("href")).toBe("/pedidos/5");
    expect(screen.getByRole("link", { name: "Ir al inicio" }).getAttribute("href")).toBe("/pedidos");
    expect(screen.queryByRole("link", { name: "Cargar otro" })).toBeNull();
  });
});

describe.each([
  ["/pedidos/5", DetallePage],
  ["/pedidos/5/guardado", GuardadoPage],
])("comprobante por WhatsApp en %s", (_ruta, Page) => {
  const abrir = async (p: Partial<PedidoDetalle> = {}, saldo = 5000) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle(p));
    vi.mocked(saldoDePedido).mockResolvedValue(saldo);
    return render(await Page(props("5")));
  };
  const mensaje = () => {
    const href = screen.getByRole("link", { name: "Mandarle el comprobante" }).getAttribute("href")!;
    expect(href).toMatch(/^https:\/\/wa\.me\/5491123456789\?text=/);
    return new URL(href).searchParams.get("text")!;
  };

  it.each(["recibido", "listo"] as const)("%s: botón con el mensaje del pedido", async (estado) => {
    await abrir({ estado });
    expect(saldoDePedido).toHaveBeenCalledWith(getDb(), 1, 5);
    const t = mensaje();
    for (const dato of ["Espuma", "Ana", "#12", "$8.000", "Seña: $3.000", "Resta: $5.000"]) {
      expect(t).toContain(dato);
    }
  });

  it("sin pagos vigentes el mensaje no menciona la seña", async () => {
    await abrir({}, 8000);
    expect(mensaje()).not.toMatch(/seña|resta/i);
  });

  it("con todo pago el mensaje dice Pagado", async () => {
    await abrir({}, 0);
    expect(mensaje()).toContain("Pagado");
  });

  it("se puede volver a mandar, con la seña cargada después", async () => {
    const primera = await abrir({}, 8000);
    expect(mensaje()).not.toContain("Seña");
    primera.unmount();
    await abrir({}, 5000);
    expect(mensaje()).toContain("Seña: $3.000");
  });

  it.each(["recibido", "listo"] as const)("%s sin teléfono: sin botón y con el papelito", async (estado) => {
    await abrir({ estado, clienteTelefono: null, numero: 42 });
    expect(screen.queryByRole("link", { name: "Mandarle el comprobante" })).toBeNull();
    screen.getByText("Sin teléfono: anotale el #42 en un papelito para que retire.");
  });

  it.each(["entregado", "cancelado"] as const)("%s: ni botón ni papelito", async (estado) => {
    await abrir({ estado });
    expect(screen.queryByRole("link", { name: "Mandarle el comprobante" })).toBeNull();
    expect(screen.queryByText(/anotale el/)).toBeNull();
  });

  it.each(["entregado", "cancelado"] as const)("%s sin teléfono: tampoco el papelito", async (estado) => {
    await abrir({ estado, clienteTelefono: null });
    expect(screen.queryByText(/anotale el/)).toBeNull();
  });
});

describe("lista de pedidos", () => {
  const abrir = async (params: Record<string, string | string[]>) =>
    render(await PedidosPage({ searchParams: Promise.resolve(params) }));

  it.each<[Record<string, string | string[]>, string | undefined, string | undefined]>([
    [{}, undefined, undefined],
    [{ estado: "listo", q: "  ana " }, "listo", "ana"],
    [{ estado: "inventado", q: "   " }, undefined, undefined],
    [{ estado: ["listo", "recibido"], q: ["a", "b"] }, undefined, undefined],
    [{ q: "12" }, undefined, "12"],
  ])("%j consulta estado=%s texto=%s", async (params, estado, texto) => {
    await abrir(params);
    expect(listarPedidos).toHaveBeenCalledWith(getDb(), 1, { estado, texto });
  });

  it.each<[Record<string, string>, boolean]>([
    [{}, false],
    [{ estado: "listo" }, true],
    [{ q: "ana" }, true],
  ])("%j → hayFiltro %s", async (params, hayFiltro) => {
    await abrir(params);
    expect(recibio("lista")).toEqual({ pedidos: [], hayFiltro });
  });

  it("pasa la búsqueda al buscador y a las pestañas", async () => {
    await abrir({ estado: "listo", q: "ana" });
    expect(recibio("buscador")).toEqual({ estado: "listo", valorInicial: "ana" });
    expect(recibio("pestanas")).toEqual({
      estadoActual: "listo",
      texto: "ana",
      conteos: { recibido: 4, listo: 3, entregado: 5, cancelado: 2 },
    });
  });

  it("los conteos son del lavadero de la sesión, sin aplicar la búsqueda", async () => {
    await abrir({ estado: "listo", q: "ana" });
    expect(contarPedidosPorEstado).toHaveBeenCalledWith(getDb(), 1);
  });

  it("sin búsqueda el buscador arranca vacío", async () => {
    await abrir({});
    expect(recibio("buscador")).toEqual({ valorInicial: "" });
  });

  it("muestra un botón + Nuevo arriba que lleva a /pedidos/nuevo", async () => {
    await abrir({});
    screen.getByRole("heading", { name: "Pedidos" });
    expect(screen.getByRole("link", { name: "+ Nuevo" }).getAttribute("href")).toBe("/pedidos/nuevo");
  });
});

describe("caja", () => {
  const caja = {
    porMedio: { efectivo: 1000, transferencia: 2000, mercado_pago: 3000, tarjeta: 0 },
    cobrado: 6000,
    porCobrar: 4500,
  };
  const abrir = async (params: { fecha?: string | string[] }) =>
    render(await CajaPage({ searchParams: Promise.resolve(params) }));

  beforeEach(() => {
    // 01:30Z del 17 todavía es 16 a la noche en Argentina.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-17T01:30:00Z"));
    vi.mocked(cajaDelDia).mockResolvedValue(caja);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([{}, { fecha: "   " }])("%j usa el día de hoy en Argentina", async (params) => {
    await abrir(params);
    expect(cajaDelDia).toHaveBeenCalledWith(getDb(), 1, "2026-12-16");
    screen.getByText("Hoy (2026-12-16)");
  });

  it.each([{ fecha: " 2026-12-01 " }, { fecha: ["2026-12-01", "2026-12-02"] }])("%j usa esa fecha", async (params) => {
    await abrir(params);
    expect(cajaDelDia).toHaveBeenCalledWith(getDb(), 1, "2026-12-01");
    screen.getByText("Resumen del 2026-12-01");
    expect(recibio("selector")).toEqual({ fecha: "2026-12-01", hoy: "2026-12-16" });
  });

  it("muestra cobrado, falta cobrar y el detalle por medio (sumando transferencia y mercado pago)", async () => {
    const { container } = await abrir({});
    expect(container.textContent).toContain("Cobrado$6.000");
    expect(container.textContent).toContain("Falta cobrar$4.500");
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Efectivo",
      "Transferencia / Mercado Pago",
      "Tarjeta",
    ]);
    expect(screen.getAllByRole("definition").map((t) => t.textContent)).toEqual([
      "$1.000",
      "$5.000",
      "$0",
    ]);
  });

  it("fecha inválida: muestra el error de dominio y ningún total", async () => {
    vi.mocked(cajaDelDia).mockRejectedValue(new ErrorDominio("DATOS_INVALIDOS"));
    const { container } = await abrir({ fecha: "ayer" });
    expect(screen.getByRole("alert").textContent).toBe("Los datos ingresados no son válidos.");
    expect(container.textContent).not.toContain("Cobrado");
  });

  it("un error que no es de dominio se propaga", async () => {
    vi.mocked(cajaDelDia).mockRejectedValue(new Error("se cayó la base"));
    await expect(abrir({})).rejects.toThrow("se cayó la base");
  });

  it("sin caja ni error no muestra totales", async () => {
    vi.mocked(cajaDelDia).mockResolvedValue(null as never);
    const { container } = await abrir({});
    expect(container.textContent).not.toContain("Cobrado");
  });
});

describe("resto de app/", () => {
  it("la raíz redirige a /pedidos", () => {
    expect(() => HomePage()).toThrow("REDIRECT:/pedidos");
  });

  it("nuevo pedido muestra el formulario", async () => {
    render(await NuevoPage());
    screen.getByRole("heading", { name: "Nuevo pedido" });
    screen.getByText("formulario nuevo");
  });

  it("el layout raíz es en español y envuelve a los hijos", () => {
    const html = RootLayout({ children: "hijo" });
    expect(html.props.lang).toBe("es");
    expect(html.props.children.props.children).toBe("hijo");
    expect(metadata.title).toBe("Lavadero");
  });

  it("el manifest abre la app en /pedidos como standalone", () => {
    expect(manifest()).toMatchObject({ start_url: "/pedidos", display: "standalone" });
    expect(manifest().icons?.map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
  });

  it("globals.css da cursor pointer a los botones habilitados y no a los deshabilitados", () => {
    const css = readFileSync(path.resolve(process.cwd(), "app/globals.css"), "utf8");
    expect(css).toMatch(/button[\s\S]*cursor\s*:\s*pointer/);
    expect(css).toMatch(
      /button\s*(?::not\(:disabled\)|:enabled)|button:disabled[\s\S]*cursor\s*:\s*(?:default|not-allowed|auto)/,
    );
  });
});
