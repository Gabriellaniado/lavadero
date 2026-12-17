// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cancelarAction,
  entregarAction,
  marcarListoAction,
} from "@/components/detalle/estado/actions";
import { ControlesEstado } from "@/components/detalle/estado/ControlesEstado";
import { ERROR_RED } from "@/components/detalle/formato";

const { router } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/link", () => ({
  default: (props: ComponentProps<"a">) => <a {...props} />,
}));
vi.mock("@/components/detalle/estado/actions", () => ({
  cancelarAction: vi.fn(),
  entregarAction: vi.fn(),
  marcarListoAction: vi.fn(),
}));

const WA = "https://wa.me/5491123456789?text=hola";
type Props = ComponentProps<typeof ControlesEstado>;
const props = (p: Partial<Props> = {}): Props => ({
  pedidoId: 7,
  estado: "recibido",
  saldo: 5000,
  tienePagosVigentes: false,
  avisoHref: null,
  cliente: "Ana",
  ...p,
});
const montar = (p: Partial<Props> = {}) => render(<ControlesEstado {...props(p)} />);
const click = async (nombre: string | RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: nombre }));
  });
};

/** Acciones visibles (botones y links), sin los dos links chicos de abajo. */
function acciones() {
  return Array.from(document.querySelectorAll("button, a"))
    .map((e) => `${e.tagName === "A" ? "link" : "botón"}:${e.textContent}`)
    .filter((t) => t !== "link:Ver pagos" && t !== "botón:Cancelar pedido");
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("qué botón aparece (tabla de H10)", () => {
  it.each<[string, Partial<Props>, string[]]>([
    ["recibido con saldo", { estado: "recibido", saldo: 5000 }, ["botón:Ya está lista", "link:Cobrar"]],
    ["recibido sin saldo", { estado: "recibido", saldo: 0 }, ["botón:Ya está lista"]],
    ["listo con saldo y teléfono", { estado: "listo", saldo: 5000, avisoHref: WA }, ["link:Avisarle que está lista", "link:Cobrar $5.000"]],
    ["listo sin saldo y con teléfono", { estado: "listo", saldo: 0, avisoHref: WA }, ["botón:Entregar", "link:Avisarle que está lista"]],
    ["entregado con saldo", { estado: "entregado", saldo: 1200 }, ["link:Cobrar $1.200", "link:Volver al inicio"]],
    ["entregado sin saldo", { estado: "entregado", saldo: 0 }, ["link:Volver al inicio"]],
    ["cancelado", { estado: "cancelado", saldo: 5000 }, []],
  ])("%s", (_caso, p, esperado) => {
    montar(p);
    expect(acciones()).toEqual(esperado);
  });

  it.each([
    [5000, "link:Cobrar $5.000"],
    [0, "botón:Entregar"],
  ])("listo sin teléfono (saldo %i): sin link de aviso y con la explicación", (saldo, principal) => {
    montar({ estado: "listo", saldo, avisoHref: null });
    expect(acciones()).toEqual([principal]);
    screen.getByText("No se le puede avisar: el cliente no dejó teléfono");
  });

  it.each(["recibido", "entregado", "cancelado"] as const)("%s no habla del aviso", (estado) => {
    montar({ estado });
    expect(screen.queryByText(/No se le puede avisar/)).toBeNull();
  });

  it("Cobrar lleva a la pantalla de cobro del pedido", () => {
    montar({ estado: "listo" });
    expect(screen.getByRole("link", { name: "Cobrar $5.000" }).getAttribute("href")).toBe("/pedidos/7/cobrar");
  });

  it("H24: tocar el aviso deja abrir WhatsApp y vuelve a /pedidos", () => {
    montar({ estado: "listo", avisoHref: WA });
    const link = screen.getByRole("link", { name: "Avisarle que está lista" });
    expect(fireEvent.click(link)).toBe(true);
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/pedidos");
  });

  it("el aviso abre WhatsApp en pestaña nueva y lleva un SVG inline aria-hidden", () => {
    montar({ estado: "listo", avisoHref: WA });
    const link = screen.getByRole("link", { name: "Avisarle que está lista" });
    expect(link.getAttribute("href")).toBe(WA);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    const svg = link.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
  });

  it("en entregado Volver al inicio lleva a /pedidos y queda arriba de Ver pagos", () => {
    montar({ estado: "entregado", saldo: 0 });
    const volver = screen.getByRole("link", { name: "Volver al inicio" });
    const verPagos = screen.getByRole("link", { name: "Ver pagos" });
    expect(volver.getAttribute("href")).toBe("/pedidos");
    expect(verPagos.getAttribute("href")).toBe("/pedidos/7/pagos");
    expect(volver.compareDocumentPosition(verPagos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each(["recibido", "listo", "entregado", "cancelado"] as const)("Ver pagos está siempre (%s)", (estado) => {
    montar({ estado });
    expect(screen.getByRole("link", { name: "Ver pagos" }).getAttribute("href")).toBe("/pedidos/7/pagos");
  });

  it.each<[Props["estado"], boolean, boolean]>([
    ["recibido", false, true],
    ["listo", false, true],
    ["recibido", true, false],
    ["listo", true, false],
    ["entregado", false, false],
    ["cancelado", false, false],
  ])("Cancelar pedido: %s, pagos vigentes %s → visible %s", (estado, tienePagosVigentes, visible) => {
    montar({ estado, tienePagosVigentes });
    expect(screen.queryByRole("button", { name: "Cancelar pedido" }) !== null).toBe(visible);
  });
});

describe("acciones", () => {
  it.each([
    [["Ya está lista"], { estado: "recibido" }, marcarListoAction],
    [["Entregar", "Sí, entregar"], { estado: "listo", saldo: 0 }, entregarAction],
  ] as const)("%j llama a su action con el pedido", async (toques, p, accion) => {
    vi.mocked(accion).mockResolvedValue({ ok: true });
    montar(p);
    for (const t of toques) await click(t);
    expect(accion).toHaveBeenCalledWith(7);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("Ya está lista queda deshabilitado mientras está pendiente", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(marcarListoAction).mockReturnValue(new Promise((r) => (resolver = r)));
    montar();
    await click("Ya está lista");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Actualizando..." }).disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Ya está lista" }).disabled).toBe(false);
  });

  it("Ya está lista es de un toque: no pregunta nada", async () => {
    vi.mocked(marcarListoAction).mockResolvedValue({ ok: true });
    montar();
    await click("Ya está lista");
    expect(marcarListoAction).toHaveBeenCalledOnce();
    expect(screen.queryByText(/¿/)).toBeNull();
  });

  it("error de negocio: muestra el mensaje y refresca", async () => {
    vi.mocked(entregarAction).mockResolvedValue({ ok: false, codigo: "SALDO_PENDIENTE", mensaje: "Debe plata" });
    montar({ estado: "listo", saldo: 0 });
    await click("Entregar");
    await click("Sí, entregar");
    expect(screen.getByRole("alert").textContent).toBe("Debe plata");
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it("corte de red: muestra el aviso de red y refresca", async () => {
    vi.mocked(marcarListoAction).mockRejectedValue(new Error("offline"));
    montar();
    await click("Ya está lista");
    expect(screen.getByRole("alert").textContent).toBe(ERROR_RED);
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it("el error sobrevive al refresh que trae datos nuevos y se borra con el siguiente cambio", async () => {
    vi.mocked(entregarAction).mockResolvedValue({ ok: false, codigo: "SALDO_PENDIENTE", mensaje: "Debe plata" });
    const { rerender } = montar({ estado: "listo", saldo: 0 });
    await click("Entregar");
    await click("Sí, entregar");

    rerender(<ControlesEstado {...props({ estado: "listo", saldo: 800 })} />);
    expect(screen.getByRole("alert").textContent).toBe("Debe plata");

    rerender(<ControlesEstado {...props({ estado: "entregado", saldo: 0 })} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("un reintento exitoso borra el error anterior", async () => {
    vi.mocked(marcarListoAction).mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ ok: true });
    montar();
    await click("Ya está lista");
    await click("Ya está lista");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("entregar", () => {
  const listo = { estado: "listo", saldo: 0 } as const;

  it.each(["Ana", "Juan Gómez"])("pregunta antes, con el nombre del cliente (%s), y no llama a la action", async (cliente) => {
    montar({ ...listo, cliente });
    await click("Entregar");
    screen.getByText(`¿Le entregaste la ropa a ${cliente}?`);
    screen.getByRole("button", { name: "Sí, entregar" });
    screen.getByRole("button", { name: "No" });
    expect(entregarAction).not.toHaveBeenCalled();
  });

  it("H23: No va a la izquierda y Sí, entregar a la derecha", async () => {
    montar(listo);
    await click("Entregar");
    const orden = screen.getAllByRole("button").map((b) => b.textContent);
    expect(orden.filter((t) => t === "No" || t === "Sí, entregar")).toEqual(["No", "Sí, entregar"]);
  });

  it("No cierra la pregunta sin entregar", async () => {
    montar(listo);
    await click("Entregar");
    await click("No");
    expect(screen.queryByText(/¿Le entregaste/)).toBeNull();
    screen.getByRole("button", { name: "Entregar" });
    expect(entregarAction).not.toHaveBeenCalled();
  });

  it("Sí, entregar llama una sola vez a la action", async () => {
    vi.mocked(entregarAction).mockResolvedValue({ ok: true });
    montar(listo);
    await click("Entregar");
    await click("Sí, entregar");
    expect(entregarAction).toHaveBeenCalledExactlyOnceWith(7);
  });

  it("mientras entrega, los dos botones quedan deshabilitados", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(entregarAction).mockReturnValue(new Promise((r) => (resolver = r)));
    montar(listo);
    await click("Entregar");
    await click("Sí, entregar");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Entregando..." }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No" }).disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
  });

  it("si cambian los datos del pedido, la pregunta abierta se cierra", async () => {
    const { rerender } = montar(listo);
    await click("Entregar");
    rerender(<ControlesEstado {...props({ estado: "entregado", saldo: 0 })} />);
    expect(screen.queryByText(/¿Le entregaste/)).toBeNull();
  });
});

describe("cancelar con pagos vigentes", () => {
  const aviso = "Para cancelar, anulá antes los pagos.";

  it.each<[Props["estado"], boolean, boolean]>([
    ["recibido", true, true],
    ["listo", true, true],
    ["recibido", false, false],
    ["listo", false, false],
    ["entregado", true, false],
    ["cancelado", true, false],
    ["cancelado", false, false],
  ])("%s, pagos vigentes %s → se lee el aviso: %s", (estado, tienePagosVigentes, visible) => {
    montar({ estado, tienePagosVigentes });
    expect(screen.queryByText(aviso) !== null).toBe(visible);
    if (visible) expect(screen.queryByRole("button", { name: "Cancelar pedido" })).toBeNull();
  });
});

describe("cancelar pedido", () => {
  it("pide confirmación antes de llamar a la action", async () => {
    montar();
    await click("Cancelar pedido");
    screen.getByText("¿Seguro que querés cancelar este pedido?");
    expect(cancelarAction).not.toHaveBeenCalled();
  });

  it("H23: No, volver va a la izquierda y Sí, cancelar a la derecha", async () => {
    montar();
    await click("Cancelar pedido");
    const orden = screen.getAllByRole("button").map((b) => b.textContent);
    expect(orden.filter((t) => t === "No, volver" || t === "Sí, cancelar")).toEqual(["No, volver", "Sí, cancelar"]);
  });

  it("No, volver cierra la confirmación sin cancelar", async () => {
    montar();
    await click("Cancelar pedido");
    await click("No, volver");
    expect(screen.queryByText(/¿Seguro/)).toBeNull();
    expect(cancelarAction).not.toHaveBeenCalled();
  });

  it("Sí, cancelar llama a la action y cierra la confirmación", async () => {
    vi.mocked(cancelarAction).mockResolvedValue({ ok: true });
    montar();
    await click("Cancelar pedido");
    await click("Sí, cancelar");
    expect(cancelarAction).toHaveBeenCalledWith(7);
    expect(screen.queryByText(/¿Seguro/)).toBeNull();
  });

  it("mientras cancela, los dos botones quedan deshabilitados", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(cancelarAction).mockReturnValue(new Promise((r) => (resolver = r)));
    montar();
    await click("Cancelar pedido");
    await click("Sí, cancelar");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Cancelando..." }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No, volver" }).disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
  });

  it("abrir la confirmación borra un error anterior", async () => {
    vi.mocked(marcarListoAction).mockRejectedValue(new Error("offline"));
    montar();
    await click("Ya está lista");
    await click("Cancelar pedido");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("si cambian los datos del pedido, la confirmación abierta se cierra", async () => {
    const { rerender } = montar();
    await click("Cancelar pedido");
    rerender(<ControlesEstado {...props({ estado: "listo" })} />);
    expect(screen.queryByText(/¿Seguro/)).toBeNull();
  });
});
