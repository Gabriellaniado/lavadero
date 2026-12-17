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
  useRouter: () => ({ push: () => {} }),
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

const props = (id: string, searchParams: Record<string, string> = {}) => ({
  params: Promise.resolve({ id }),
  searchParams: Promise.resolve(searchParams),
});
const recibio = (testId: string) => JSON.parse(screen.getByTestId(testId).textContent!);
const detalle = (p: Partial<PedidoDetalle> = {}): PedidoDetalle => ({
  id: 5,
  numero: 12,
  total: 8000,
  estado: "listo",
  clienteNombre: "Ana",
  clienteTelefono: "5491123456789",
  lavaderoNombre: "Espuma",
  createdAt: new Date(),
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
      cliente: "Ana",
      avisoHref: expect.stringMatching(/^https:\/\/wa\.me\/5491123456789\?text=/),
    });
  });

  it.each(["recibido", "entregado", "cancelado"] as const)("%s no arma link de aviso", async (estado) => {
    await abrir({ estado });
    expect(recibio("controles").avisoHref).toBeNull();
  });
});

describe("detalle: hace cuánto entró", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["2026-12-17T12:00:00Z", "hoy"],
    ["2026-12-16T12:00:00Z", "ayer"],
    ["2026-12-14T12:00:00Z", "hace 3 días"],
  ])("creado %s → %s", async (creado, texto) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-17T15:00:00Z"));
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ createdAt: new Date(creado) }));
    const { container } = render(await DetallePage(props("5")));
    expect(container.textContent).toContain(texto);
  });
});

describe("detalle: aviso de cobro", () => {
  // Sólo el atributo explícito: los <output> de los mocks tienen rol status implícito.
  const aviso = () => document.querySelector('[role="status"]');
  const abrir = async (searchParams: Record<string, string>) =>
    render(await DetallePage(props("5", searchParams)));

  it.each([
    [{ cobrado: "3000", medio: "efectivo" }, "Cobraste $3.000 en Efectivo"],
    [{ cobrado: "5000", medio: "transferencia" }, "Cobraste $5.000 en Transferencia / Mercado Pago"],
    [{ cobrado: "800", medio: "tarjeta" }, "Cobraste $800 en Tarjeta"],
  ])("%j → %s", async (params, texto) => {
    await abrir(params);
    expect(aviso()?.textContent).toBe(texto);
  });

  it.each<Record<string, string>>([
    {},
    { cobrado: "3000" },
    { medio: "efectivo" },
    { cobrado: "abc", medio: "efectivo" },
    { cobrado: "0", medio: "efectivo" },
    { cobrado: "3000", medio: "cheque" },
  ])("%j: sin aviso", async (params) => {
    await abrir(params);
    expect(aviso()).toBeNull();
    expect(screen.queryByText(/Cobraste/)).toBeNull();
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
    const burbuja = screen.getByTestId("burbuja");
    expect(burbuja.textContent).toMatch(/^\s*BOLSA\s*12\s*$/);
    expect(burbuja.contains(screen.getByTestId("numero-bolsa"))).toBe(true);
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

describe("un solo botón verde por pantalla", () => {
  it.each([
    ["detalle", "recibido", "boton", DetallePage],
    ["detalle", "listo", "link", DetallePage],
    ["guardado", "recibido", "boton", GuardadoPage],
    ["guardado", "listo", "boton", GuardadoPage],
  ] as const)("%s en %s: el comprobante es %s", async (_pantalla, estado, variante, Page) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ estado }));
    render(await Page(props("5")));
    const link = screen.getByRole("link", { name: "Mandarle el comprobante" });
    expect(link.getAttribute("data-variante")).toBe(variante);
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

describe("lista de pedidos: últimos 10 sólo en Entregado", () => {
  const abrir = async (params: Record<string, string | string[]>) =>
    render(await PedidosPage({ searchParams: Promise.resolve(params) }));
  const hay = (n: number) =>
    vi.mocked(listarPedidos).mockResolvedValue(
      Array.from({ length: n }, (_, i) => ({
        id: n - i,
        numero: n - i,
        cliente: "Ana",
        telefono: null,
        estado: "entregado" as const,
        total: 1000,
        saldo: 0,
        createdAt: new Date(),
      })),
    );
  const filtro = () => vi.mocked(listarPedidos).mock.calls[0][2] as { limite?: number };
  const verMas = () => {
    const href: string | undefined = recibio("lista").verMasHref;
    if (href === undefined) return undefined;
    const url = new URL(href, "http://test");
    return { ruta: url.pathname, ...Object.fromEntries(url.searchParams) };
  };

  it.each<Record<string, string>>([
    { estado: "entregado" },
    { estado: "entregado", q: "ana" },
  ])("%j pide 11 a la query (10 + uno para saber si hay más)", async (params) => {
    await abrir(params);
    expect(listarPedidos).toHaveBeenCalledOnce();
    expect(filtro()).toEqual({ estado: "entregado", texto: params.q, limite: 11 });
  });

  it.each<Record<string, string>>([
    {},
    { estado: "recibido" },
    { estado: "listo" },
    { estado: "cancelado" },
    { q: "ana" },
    { estado: "recibido", q: "ana" },
    { estado: "listo", q: "ana" },
    { estado: "cancelado", q: "ana" },
    { estado: "cancelado", ver: "20" },
    { q: "ana", ver: "20" },
  ])("%j muestra todos: sin límite ni Ver más", async (params) => {
    hay(35);
    await abrir(params);
    expect(filtro().limite).toBeUndefined();
    expect(recibio("lista").pedidos).toHaveLength(35);
    expect(verMas()).toBeUndefined();
  });

  it.each([
    ["20", 21],
    ["30", 31],
  ])("ver=%s pide %i", async (ver, limite) => {
    await abrir({ estado: "entregado", ver });
    expect(filtro().limite).toBe(limite);
  });

  it.each<[string | string[]]>([["abc"], [""], ["-5"], ["0"], ["NaN"], [["20", "30"]]])(
    "ver=%j se trata como 10",
    async (ver) => {
      await abrir({ estado: "entregado", ver });
      expect(filtro().limite).toBe(11);
    },
  );

  it.each(["999999999", "99999999999999999999", "1e400", "Infinity"])(
    "ver=%s se acota a un LIMIT que Postgres acepta",
    async (ver) => {
      await abrir({ estado: "entregado", ver });
      const { limite } = filtro();
      expect(Number.isSafeInteger(limite)).toBe(true);
      expect(limite).toBeGreaterThanOrEqual(11);
      expect(limite).toBeLessThanOrEqual(2147483647);
    },
  );

  it.each([0, 7, 10])("con %i entregados no hay Ver más", async (n) => {
    hay(n);
    await abrir({ estado: "entregado" });
    expect(filtro().limite).toBe(11);
    expect(recibio("lista").pedidos).toHaveLength(n);
    expect(verMas()).toBeUndefined();
  });

  it("con 11 muestra los primeros 10 y Ver más a ver=20", async () => {
    hay(11);
    await abrir({ estado: "entregado" });
    expect(recibio("lista").pedidos.map((p: { numero: number }) => p.numero)).toEqual([
      11, 10, 9, 8, 7, 6, 5, 4, 3, 2,
    ]);
    expect(verMas()).toEqual({ ruta: "/pedidos", estado: "entregado", ver: "20" });
  });

  it("con ver=20 y más pedidos muestra 20 y Ver más a ver=30", async () => {
    hay(21);
    await abrir({ estado: "entregado", ver: "20" });
    expect(recibio("lista").pedidos).toHaveLength(20);
    expect(verMas()).toEqual({ ruta: "/pedidos", estado: "entregado", ver: "30" });
  });

  it("con ver=20 y exactamente 20 no hay Ver más", async () => {
    hay(20);
    await abrir({ estado: "entregado", ver: "20" });
    expect(filtro().limite).toBe(21);
    expect(recibio("lista").pedidos).toHaveLength(20);
    expect(verMas()).toBeUndefined();
  });

  it("Ver más conserva estado y q", async () => {
    hay(11);
    await abrir({ estado: "entregado", q: "ana paz & cía" });
    expect(verMas()).toEqual({ ruta: "/pedidos", estado: "entregado", q: "ana paz & cía", ver: "20" });
  });

  // Regresión: sin `ver` en lo que reciben, cambiar de filtro o de búsqueda vuelve a 10.
  it("ni las pestañas ni el buscador reciben ver, y los conteos siguen siendo del total", async () => {
    await abrir({ estado: "entregado", q: "ana", ver: "30" });
    expect(recibio("buscador")).toEqual({ estado: "entregado", valorInicial: "ana" });
    expect(recibio("pestanas")).toEqual({
      estadoActual: "entregado",
      texto: "ana",
      conteos: { recibido: 4, listo: 3, entregado: 5, cancelado: 2 },
    });
    expect(contarPedidosPorEstado).toHaveBeenCalledWith(getDb(), 1);
  });
});

describe("consultas en paralelo", () => {
  function diferido<T>() {
    let resolver!: (v: T) => void;
    const promesa = new Promise<T>((r) => {
      resolver = r;
    });
    return { promesa, resolver };
  }
  const saldoPedido = () => expect(saldoDePedido).toHaveBeenCalledWith(getDb(), 1, 5);

  it.each<[string, (p: ReturnType<typeof props>) => Promise<unknown>, () => void]>([
    ["detalle: saldo", DetallePage, saldoPedido],
    ["detalle: pagos vigentes", DetallePage, () => expect(obtenerTienePagosVigentes).toHaveBeenCalledWith(1, 5)],
    ["guardado: saldo", GuardadoPage, saldoPedido],
    ["cobrar: saldo", CobrarPage, saldoPedido],
    ["pagos: lista de pagos", PagosPage, () => expect(obtenerPagosDePedido).toHaveBeenCalledWith(1, 5)],
  ])("%s se pide antes de que responda el pedido", async (_caso, Page, sePidio) => {
    const pedido = diferido<PedidoDetalle | null>();
    vi.mocked(obtenerPedidoDetalle).mockReturnValue(pedido.promesa);
    const pagina = Page(props("5"));
    try {
      await vi.waitFor(() => {
        expect(obtenerPedidoDetalle).toHaveBeenCalledWith(1, 5);
        sePidio();
      }, { timeout: 200 });
    } finally {
      pedido.resolver(detalle());
      await pagina;
    }
  });

  describe.each<[string, (p: ReturnType<typeof props>) => Promise<unknown>]>([
    ["detalle", DetallePage],
    ["guardado", GuardadoPage],
    ["cobrar", CobrarPage],
  ])("%s", (_nombre, Page) => {
    it("id inexistente o ajeno: 404 aunque saldoDePedido falle antes con NO_ENCONTRADO", async () => {
      const pedido = diferido<PedidoDetalle | null>();
      vi.mocked(obtenerPedidoDetalle).mockReturnValue(pedido.promesa);
      vi.mocked(saldoDePedido).mockRejectedValue(new ErrorDominio("NO_ENCONTRADO"));
      const resultado = Page(props("5")).then(
        () => "sin error",
        (e: Error) => e.message,
      );
      await new Promise((r) => setTimeout(r, 30));
      pedido.resolver(null);
      expect(await resultado).toBe("NOT_FOUND");
      saldoPedido();
    });

    it("un error del saldo que no es NO_ENCONTRADO se propaga", async () => {
      vi.mocked(saldoDePedido).mockRejectedValue(new Error("se cayó la base"));
      await expect(Page(props("5"))).rejects.toThrow("se cayó la base");
    });

    it("otro error de dominio del saldo tampoco es un 404", async () => {
      vi.mocked(saldoDePedido).mockRejectedValue(new ErrorDominio("DATOS_INVALIDOS"));
      await expect(Page(props("5"))).rejects.toThrow("Los datos ingresados no son válidos.");
    });

    it("un error al leer el pedido se propaga", async () => {
      vi.mocked(obtenerPedidoDetalle).mockRejectedValue(new Error("se cayó la base"));
      await expect(Page(props("5"))).rejects.toThrow("se cayó la base");
    });
  });

  it("detalle: un error al leer los pagos vigentes se propaga", async () => {
    vi.mocked(obtenerTienePagosVigentes).mockRejectedValue(new Error("se cayó la base"));
    await expect(DetallePage(props("5"))).rejects.toThrow("se cayó la base");
  });

  it("pagos: id inexistente o ajeno da 404, habiendo pedido los pagos a la vez", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(null);
    await expect(PagosPage(props("5"))).rejects.toThrow("NOT_FOUND");
    expect(obtenerPagosDePedido).toHaveBeenCalledWith(1, 5);
  });

  it("pagos: un error al leer los pagos se propaga", async () => {
    vi.mocked(obtenerPagosDePedido).mockRejectedValue(new Error("se cayó la base"));
    await expect(PagosPage(props("5"))).rejects.toThrow("se cayó la base");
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
    screen.getByText("Hoy, miércoles 16 de diciembre");
  });

  it("de día, hoy es jueves 17", async () => {
    vi.setSystemTime(new Date("2026-12-17T15:00:00Z"));
    await abrir({});
    screen.getByText("Hoy, jueves 17 de diciembre");
  });

  it.each([
    ["2026-12-15", "martes 15 de diciembre"],
    ["2026-12-13", "domingo 13 de diciembre"],
  ])("otro día (%s) se muestra como %s", async (fecha, texto) => {
    await abrir({ fecha });
    screen.getByText(texto);
  });

  it.each([{}, { fecha: "2026-12-01" }])("%j: el encabezado nunca muestra la fecha en ISO", async (params) => {
    const { container } = await abrir(params);
    expect(container.querySelector("header")!.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it.each(["ayer", "2026-13-45"])("fecha inválida %j: muestra el error, no explota ni escribe un ISO en el encabezado", async (fecha) => {
    vi.mocked(cajaDelDia).mockRejectedValue(new ErrorDominio("DATOS_INVALIDOS"));
    const { container } = await abrir({ fecha });
    screen.getByRole("alert");
    expect(container.querySelector("header")!.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}|Invalid/);
  });

  it.each([{ fecha: " 2026-12-01 " }, { fecha: ["2026-12-01", "2026-12-02"] }])("%j usa esa fecha", async (params) => {
    await abrir(params);
    expect(cajaDelDia).toHaveBeenCalledWith(getDb(), 1, "2026-12-01");
    screen.getByText("martes 1 de diciembre");
    expect(recibio("selector")).toEqual({ fecha: "2026-12-01", hoy: "2026-12-16" });
  });

  it("la deuda va aparte de lo del día, con el título Te deben en total", async () => {
    const { container } = await abrir({});
    const titulo = screen.getByRole("heading", { name: "Te deben en total" });
    const seccion = titulo.closest("section")!;
    expect(seccion.textContent).toContain("$4.500");
    expect(seccion.textContent).not.toContain("Cobrado");
    expect(seccion.textContent).not.toContain("$6.000");
    expect(container.textContent).not.toContain("Falta cobrar");
  });

  it("muestra cobrado y el detalle por medio (sumando transferencia y mercado pago)", async () => {
    const { container } = await abrir({});
    expect(container.textContent).toContain("Cobrado$6.000");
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
