// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuscadorPedidos } from "@/components/lista/BuscadorPedidos";
import { ListaPedidos } from "@/components/lista/ListaPedidos";
import { PestanasEstado } from "@/components/lista/PestanasEstado";
import type { PedidoResumen } from "@/lib/pedidos/buscar";

const { router } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: ({ scroll, ...props }: ComponentProps<"a"> & { scroll?: boolean }) => (
    <a data-scroll={String(scroll)} {...props} />
  ),
}));

const pedido = (p: Partial<PedidoResumen> = {}): PedidoResumen => ({
  id: 8,
  numero: 12,
  cliente: "Ana",
  telefono: "5491123456789",
  estado: "listo",
  total: 8000,
  saldo: 3000,
  createdAt: new Date(),
  ...p,
});

describe("ListaPedidos", () => {
  it("sin pendientes y sin búsqueda lo dice", () => {
    render(<ListaPedidos pedidos={[]} hayFiltro={false} />);
    screen.getByText("No hay pedidos pendientes.");
  });

  it("sin resultados con filtro no invita a cargar", () => {
    const { container } = render(<ListaPedidos pedidos={[]} hayFiltro />);
    screen.getByText("No encontramos pedidos con ese filtro.");
    expect(container.textContent).not.toContain("Tocá");
  });

  it("cada pedido linkea a su detalle con cliente, teléfono y total", () => {
    render(<ListaPedidos pedidos={[pedido()]} hayFiltro={false} />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/pedidos/8");
    for (const texto of ["Ana", "5491123456789", "$8.000"]) {
      expect(link.textContent).toContain(texto);
    }
  });

  it("el número va en la burbuja con el rótulo BOLSA, sin #12 ni la inicial", () => {
    render(<ListaPedidos pedidos={[pedido()]} hayFiltro={false} />);
    const link = screen.getByRole("link");
    expect(within(link).getByTestId("burbuja").textContent).toMatch(/^\s*BOLSA\s*12\s*$/);
    expect(link.textContent).not.toContain("#12");
    expect(within(link).queryByText("A")).toBeNull();
  });

  it("sin teléfono no lo muestra", () => {
    render(<ListaPedidos pedidos={[pedido({ telefono: null })]} hayFiltro={false} />);
    expect(screen.getByRole("link").textContent).not.toMatch(/549/);
  });

  it.each([
    ["recibido", "Recibido"],
    ["listo", "Listo"],
    ["entregado", "Entregado"],
    ["cancelado", "Cancelado"],
  ] as const)("el estado %s se lee como %s · hace cuánto", (estado, etiqueta) => {
    render(<ListaPedidos pedidos={[pedido({ estado })]} hayFiltro={false} />);
    expect(screen.getByRole("link").textContent).toContain(`${etiqueta} · hoy`);
  });

  it("con saldo dice cuánto falta", () => {
    render(<ListaPedidos pedidos={[pedido()]} hayFiltro={false} />);
    expect(screen.getByRole("link").textContent).toContain("Falta $3.000");
  });

  it("sin saldo dice Pagado", () => {
    render(<ListaPedidos pedidos={[pedido({ saldo: 0 })]} hayFiltro={false} />);
    screen.getByText("Pagado");
  });

  it("cancelado no dice ni Falta ni Pagado", () => {
    render(<ListaPedidos pedidos={[pedido({ estado: "cancelado" })]} hayFiltro={false} />);
    expect(screen.queryByText("Pagado")).toBeNull();
    expect(screen.getByRole("link").textContent).not.toContain("Falta");
  });
});

describe("ListaPedidos: Ver más", () => {
  const href = "/pedidos?estado=entregado&q=ana&ver=20";

  it("con verMasHref muestra el link, sin saltar al principio de la página", () => {
    render(<ListaPedidos pedidos={[pedido({ estado: "entregado" })]} hayFiltro verMasHref={href} />);
    const link = screen.getByRole("link", { name: "Ver más" });
    expect(link.getAttribute("href")).toBe(href);
    expect(link.getAttribute("data-scroll")).toBe("false");
  });

  it("sin verMasHref no hay link", () => {
    render(<ListaPedidos pedidos={[pedido({ estado: "entregado" })]} hayFiltro />);
    expect(screen.queryByRole("link", { name: "Ver más" })).toBeNull();
  });
});

describe("ListaPedidos: hace cuánto entró", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-17T15:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["2026-12-17T12:00:00Z", "hoy"],
    ["2026-12-16T12:00:00Z", "ayer"],
    ["2026-12-14T12:00:00Z", "hace 3 días"],
  ])("creado %s → %s", (creado, texto) => {
    render(<ListaPedidos pedidos={[pedido({ createdAt: new Date(creado) })]} hayFiltro={false} />);
    expect(screen.getByRole("link").textContent).toContain(`Listo · ${texto}`);
  });
});

describe("PestanasEstado", () => {
  let desplazados: { el: Element; opciones: unknown }[] = [];
  const original = Element.prototype.scrollIntoView;

  // jsdom no implementa scrollIntoView.
  beforeEach(() => {
    desplazados = [];
    Element.prototype.scrollIntoView = function (this: Element, opciones?: unknown) {
      desplazados.push({ el: this, opciones });
    };
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  const conteos = { recibido: 4, listo: 3, entregado: 5, cancelado: 2 };
  const filtros = [
    ["Pendientes", 7, "/pedidos"],
    ["Recibido", 4, "/pedidos?estado=recibido"],
    ["Listo", 3, "/pedidos?estado=listo"],
    ["Entregado", 5, "/pedidos?estado=entregado"],
    ["Cancelado", 2, "/pedidos?estado=cancelado"],
  ] as const;
  // El nombre accesible es la etiqueta y el conteo; el separador queda libre.
  const nombre = (etiqueta: string, conteo: number) => new RegExp(`^${etiqueta}\\D*${conteo}\\D*$`);

  it("muestra los cinco filtros en orden, con su conteo y su link", () => {
    render(<PestanasEstado conteos={conteos} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(5);
    filtros.forEach(([etiqueta, conteo, href], i) => {
      const link = screen.getByRole("link", { name: nombre(etiqueta, conteo) });
      expect(link).toBe(links[i]);
      expect(link.getAttribute("href")).toBe(href);
    });
  });

  it("no existe el filtro Todos", () => {
    render(<PestanasEstado conteos={conteos} />);
    expect(screen.queryByRole("link", { name: /Todos/ })).toBeNull();
  });

  it("los estados sin pedidos muestran 0", () => {
    render(<PestanasEstado conteos={{ recibido: 0, listo: 0, entregado: 0, cancelado: 0 }} />);
    for (const [etiqueta] of filtros) screen.getByRole("link", { name: nombre(etiqueta, 0) });
  });

  it("los filtros por estado conservan el texto buscado", () => {
    render(<PestanasEstado conteos={conteos} texto="ana paz" />);
    for (const [etiqueta, conteo, href] of filtros.slice(1)) {
      expect(screen.getByRole("link", { name: nombre(etiqueta, conteo) }).getAttribute("href")).toBe(`${href}&q=ana+paz`);
    }
  });

  it.each([
    [undefined, "Pendientes"],
    ["listo", "Listo"],
    ["entregado", "Entregado"],
  ] as const)("con estado %s la activa es %s", (estadoActual, activa) => {
    render(<PestanasEstado conteos={conteos} estadoActual={estadoActual} />);
    const activas = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page");
    expect(activas).toHaveLength(1);
    expect(activas[0].textContent).toContain(activa);
  });
});

describe("PestanasEstado: búsqueda y pestaña a la vista", () => {
  const conteos = { recibido: 4, listo: 3, entregado: 5, cancelado: 2 };
  const scroll = vi.fn<(el: Element, opciones: unknown) => void>();
  const original = Element.prototype.scrollIntoView;

  beforeEach(() => {
    scroll.mockReset();
    Element.prototype.scrollIntoView = function (this: Element, opciones?: unknown) {
      scroll(this, opciones);
    };
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  it("con texto y sin estado ninguna pestaña está activa y se avisa que busca en todos", () => {
    const { container } = render(<PestanasEstado conteos={conteos} texto="ana" />);
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    screen.getByText("Resultados en todos los pedidos");
    expect(scroll).not.toHaveBeenCalled();
  });

  it("con texto y estado la pestaña de ese estado está activa, sin el aviso", () => {
    render(<PestanasEstado conteos={conteos} texto="ana" estadoActual="listo" />);
    expect(screen.getByRole("link", { name: /^Listo/ }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByText("Resultados en todos los pedidos")).toBeNull();
  });

  it("sin texto no muestra el aviso", () => {
    render(<PestanasEstado conteos={conteos} />);
    expect(screen.queryByText("Resultados en todos los pedidos")).toBeNull();
  });

  it.each([
    [undefined, /^Pendientes/],
    ["entregado", /^Entregado/],
    ["cancelado", /^Cancelado/],
  ] as const)("al cargar con estado %s desplaza a la vista la pestaña %s", (estadoActual, nombre) => {
    render(<PestanasEstado conteos={conteos} estadoActual={estadoActual} />);
    const activa = screen.getByRole("link", { name: nombre });
    expect(scroll).toHaveBeenCalledWith(
      activa,
      expect.objectContaining({ block: "nearest", inline: expect.stringMatching(/^(center|nearest|start|end)$/) }),
    );
    expect(new Set(scroll.mock.calls.map((c) => c[0]))).toEqual(new Set([activa]));
  });
});

describe("BuscadorPedidos", () => {
  const input = () => screen.getByRole<HTMLInputElement>("searchbox");
  const escribir = (value: string) => fireEvent.change(input(), { target: { value } });
  const avanzar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("navega recién a los 250 ms, con el último texto", async () => {
    render(<BuscadorPedidos />);
    escribir("a");
    await avanzar(200);
    escribir("ana");
    await avanzar(249);
    expect(router.replace).not.toHaveBeenCalled();
    await avanzar(1);
    expect(router.replace).toHaveBeenCalledOnce();
    expect(router.replace).toHaveBeenCalledWith("/pedidos?q=ana");
  });

  it("conserva el estado filtrado, también en el form sin JS", async () => {
    const { container } = render(<BuscadorPedidos estado="listo" />);
    expect(container.querySelector<HTMLInputElement>('input[name="estado"]')?.value).toBe("listo");
    escribir("  ana  ");
    await avanzar(250);
    expect(router.replace).toHaveBeenCalledWith("/pedidos?estado=listo&q=ana");
  });

  it("enviar busca enseguida y cancela el debounce", async () => {
    render(<BuscadorPedidos />);
    escribir("ana");
    fireEvent.submit(screen.getByRole("search"));
    expect(router.replace).toHaveBeenCalledWith("/pedidos?q=ana");
    await avanzar(1000);
    expect(router.replace).toHaveBeenCalledOnce();
  });

  it("enviar sin cambios navega a la misma búsqueda", () => {
    render(<BuscadorPedidos valorInicial="ana" />);
    fireEvent.submit(screen.getByRole("search"));
    expect(router.replace).toHaveBeenCalledWith("/pedidos?q=ana");
  });

  it("Limpiar aparece sólo con texto", () => {
    render(<BuscadorPedidos />);
    expect(screen.queryByRole("button", { name: "Limpiar" })).toBeNull();
    escribir("a");
    screen.getByRole("button", { name: "Limpiar" });
  });

  it("Limpiar vacía, navega a la lista y cancela el debounce", async () => {
    render(<BuscadorPedidos valorInicial="ana" />);
    escribir("anab");
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(input().value).toBe("");
    expect(router.replace).toHaveBeenCalledWith("/pedidos");
    await avanzar(1000);
    expect(router.replace).toHaveBeenCalledOnce();
  });

  it("Limpiar sin debounce pendiente", () => {
    render(<BuscadorPedidos valorInicial="ana" />);
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(router.replace).toHaveBeenCalledWith("/pedidos");
  });

  it("un cambio de URL externo actualiza el campo", () => {
    const { rerender } = render(<BuscadorPedidos valorInicial="ana" />);
    rerender(<BuscadorPedidos valorInicial="beto" />);
    expect(input().value).toBe("beto");
  });

  it("no pisa lo que se escribe mientras hay un debounce pendiente", () => {
    const { rerender } = render(<BuscadorPedidos valorInicial="" />);
    escribir("ca");
    rerender(<BuscadorPedidos valorInicial="beto" />);
    expect(input().value).toBe("ca");
  });

  it("no pisa el campo mientras tiene el foco", () => {
    const { rerender } = render(<BuscadorPedidos valorInicial="ana" />);
    input().focus();
    rerender(<BuscadorPedidos valorInicial="beto" />);
    expect(input().value).toBe("ana");
  });

  it("ignora respuestas intermedias hasta que llega la búsqueda pedida", async () => {
    const { rerender } = render(<BuscadorPedidos valorInicial="" />);
    escribir("ana");
    await avanzar(250);
    rerender(<BuscadorPedidos valorInicial="an" />);
    expect(input().value).toBe("ana");
    rerender(<BuscadorPedidos valorInicial="ana" />);
    rerender(<BuscadorPedidos valorInicial="otra" />);
    expect(input().value).toBe("otra");
  });

  it("desmontar cancela el debounce", async () => {
    const { unmount } = render(<BuscadorPedidos />);
    escribir("ana");
    unmount();
    await vi.advanceTimersByTimeAsync(1000);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
