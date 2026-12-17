// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarSesion } from "@/app/login/actions";
import { LoginForm } from "@/app/login/LoginForm";
import LoginPage from "@/app/login/page";
import { SelectorFecha } from "@/app/(app)/caja/SelectorFecha";
import AppError from "@/app/(app)/error";
import AppLayout from "@/app/(app)/layout";
import { SeccionAviso } from "@/components/detalle/aviso/SeccionAviso";
import { BarraPedido } from "@/components/detalle/BarraPedido";
import {
  obtenerPagosDePedido,
  obtenerPedidoDetalle,
  obtenerTienePagosVigentes,
  type PagoItem,
  type PedidoDetalle,
} from "@/components/detalle/datos";
import { ControlesEstado } from "@/components/detalle/estado/ControlesEstado";
import { SeccionEstado } from "@/components/detalle/estado/SeccionEstado";
import { SeccionPagos } from "@/components/detalle/pagos/SeccionPagos";
import { cerrarSesion } from "@/components/salir/actions";
import { BotonSalir } from "@/components/salir/BotonSalir";
import { PasosPedido } from "@/components/detalle/PasosPedido";
import { ShellApp } from "@/components/nav/ShellApp";
import { saldoDePedido } from "@/lib/saldo";

const { router, ruta } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
  ruta: { actual: "/pedidos" },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => ruta.actual,
  redirect: vi.fn(),
}));
vi.mock("next/link", () => ({
  default: (props: ComponentProps<"a">) => <a {...props} />,
}));
vi.mock("@/app/login/actions", () => ({ iniciarSesion: vi.fn() }));
vi.mock("@/components/salir/actions", () => ({ cerrarSesion: vi.fn() }));
vi.mock("@/lib/session", () => ({ requireLavaderoId: vi.fn(async () => 1) }));
vi.mock("@/lib/saldo", () => ({ saldoDePedido: vi.fn() }));
vi.mock("@/components/detalle/datos", () => ({
  obtenerPagosDePedido: vi.fn(),
  obtenerPedidoDetalle: vi.fn(),
  obtenerTienePagosVigentes: vi.fn(),
}));
vi.mock("@/components/detalle/pagos/BotonAnularPago", () => ({
  BotonAnularPago: ({ pedidoId, pagoId }: { pedidoId: number; pagoId: number }) => (
    <button>{`Anular ${pedidoId}/${pagoId}`}</button>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ShellApp", () => {
  const montar = (path: string) => {
    ruta.actual = path;
    return render(<ShellApp botonSalir={<button>Salir</button>}>contenido</ShellApp>);
  };

  it.each(["/pedidos/5", "/pedidos/5/cobrar", "/pedidos/5/pagos", "/pedidos/5/guardado", "/pedidos/nuevos"])(
    "dentro de un pedido (%s) no hay menú ni Salir",
    (path) => {
      montar(path);
      expect(screen.queryByRole("navigation")).toBeNull();
      expect(screen.queryByRole("button", { name: "Salir" })).toBeNull();
      expect(screen.getByRole("main").textContent).toBe("contenido");
    },
  );

  it.each([
    ["/pedidos", ["Pedidos"]],
    ["/pedidos/nuevo", ["Nuevo"]],
    ["/caja", ["Caja"]],
    ["/caja/algo", ["Caja"]],
    ["/cajas", []],
    ["/pedidos/nuevo/", []],
  ])("en %s el ítem activo es %j", (path, activos) => {
    montar(path);
    screen.getByRole("button", { name: "Salir" });
    const marcados = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page");
    expect(marcados.map((l) => l.textContent?.replace(/^[^A-Za-z]+/, ""))).toEqual(activos);
  });

  it("el menú lleva a pedidos, nuevo y caja", () => {
    montar("/pedidos");
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(["/pedidos", "/pedidos/nuevo", "/caja"]);
  });

  it.each(["/pedidos", "/pedidos/nuevo", "/caja"])(
    "en %s el botón Nuevo del menú está siempre resaltado con texto blanco",
    (path) => {
      montar(path);
      const nuevo = screen.getByRole("link", { name: /Nuevo/ });
      expect(nuevo.className).toContain("bg-accion");
      expect(nuevo.className).toContain("text-white");
    },
  );

  it("el layout de la app monta el shell con el botón Salir", () => {
    ruta.actual = "/pedidos";
    render(<AppLayout>hijo</AppLayout>);
    screen.getByRole("button", { name: "Salir" });
    expect(screen.getByRole("main").textContent).toBe("hijo");
  });
});

describe("BotonSalir", () => {
  const click = async (name: string) => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name }));
    });
  };

  it("mide al menos 44px de alto", () => {
    render(<BotonSalir />);
    expect(screen.getByRole("button", { name: "Salir" }).className).toMatch(
      /(^|\s)(min-)?h-(1[1-9]|\[(4[4-9]|[5-9]\d)px\])(\s|$)/,
    );
  });

  it("Salir pide confirmación y no cierra la sesión", async () => {
    render(<BotonSalir />);
    expect(screen.queryByText("¿Querés cerrar la sesión?")).toBeNull();
    await click("Salir");
    screen.getByText("¿Querés cerrar la sesión?");
    screen.getByRole("button", { name: "Sí, salir" });
    expect(cerrarSesion).not.toHaveBeenCalled();
  });

  it("H23: No va a la izquierda y Sí, salir a la derecha", async () => {
    render(<BotonSalir />);
    await click("Salir");
    const orden = screen.getAllByRole("button").map((b) => b.textContent);
    expect(orden.filter((t) => t === "No" || t === "Sí, salir")).toEqual(["No", "Sí, salir"]);
  });

  it("No cierra la pregunta y sigue la sesión", async () => {
    render(<BotonSalir />);
    await click("Salir");
    await click("No");
    expect(screen.queryByText("¿Querés cerrar la sesión?")).toBeNull();
    screen.getByRole("button", { name: "Salir" });
    expect(cerrarSesion).not.toHaveBeenCalled();
  });

  it("Sí, salir cierra la sesión", async () => {
    render(<BotonSalir />);
    await click("Salir");
    await click("Sí, salir");
    expect(cerrarSesion).toHaveBeenCalledOnce();
  });
});

describe("PasosPedido", () => {
  it.each([
    ["recibido", "Recibido"],
    ["listo", "Listo"],
    ["entregado", "Entregado"],
  ] as const)("en %s el paso actual es %s", (estado, actual) => {
    render(<PasosPedido estado={estado} />);
    const pasos = screen.getAllByRole("listitem");
    expect(pasos.map((p) => p.textContent)).toEqual(["Recibido", "Listo", "Entregado"]);
    expect(pasos.filter((p) => p.getAttribute("aria-current") === "step").map((p) => p.textContent)).toEqual([actual]);
  });

  it.each([
    ["recibido", 0],
    ["listo", 1],
    ["entregado", 2],
  ] as const)("en %s hay %i pasos tildados", (estado, tildados) => {
    const { container } = render(<PasosPedido estado={estado} />);
    expect(container.querySelectorAll("svg")).toHaveLength(tildados);
  });

  it("cancelado reemplaza los pasos por el cartel", () => {
    render(<PasosPedido estado="cancelado" />);
    screen.getByText("Este pedido se canceló");
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("BarraPedido", () => {
  it("muestra el número y vuelve a donde le digan", () => {
    render(<BarraPedido volverHref="/pedidos/3" numero={12} />);
    expect(screen.getByRole("link", { name: "Volver" }).getAttribute("href")).toBe("/pedidos/3");
    screen.getByText("Pedido 12");
  });
});

describe("error de la app", () => {
  it("Reintentar llama a reset", () => {
    const reset = vi.fn();
    render(<AppError error={new Error("x")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});

describe("login", () => {
  const enviar = async () => {
    fireEvent.change(screen.getByLabelText("Usuario"), { target: { value: "ana" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Ingresar" }));
    });
  };

  it("la página muestra el formulario sin error", () => {
    render(<LoginPage />);
    screen.getByRole("heading", { name: "Ingresar" });
    screen.getByLabelText("Usuario");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("envía usuario y contraseña a la action", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue(null);
    render(<LoginForm />);
    await enviar();
    const form = vi.mocked(iniciarSesion).mock.calls[0][1];
    expect(Object.fromEntries(form.entries())).toEqual({ usuario: "ana", password: "clave" });
  });

  it("muestra el error que devuelve la action", async () => {
    vi.mocked(iniciarSesion).mockResolvedValue({ error: "Usuario o contraseña incorrectos." });
    render(<LoginForm />);
    await enviar();
    expect(screen.getByRole("alert").textContent).toBe("Usuario o contraseña incorrectos.");
  });

  it("deshabilita el botón mientras ingresa", async () => {
    let resolver!: (v: null) => void;
    vi.mocked(iniciarSesion).mockReturnValue(new Promise((r) => (resolver = r)));
    render(<LoginForm />);
    await enviar();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Ingresando..." }).disabled).toBe(true);
    await act(async () => resolver(null));
  });
});

describe("SelectorFecha", () => {
  const montar = (fecha = "2026-12-10") => render(<SelectorFecha fecha={fecha} hoy="2026-12-16" />);
  const cambiar = (value: string) => fireEvent.change(screen.getByLabelText("Fecha"), { target: { value } });

  it("elegir una fecha navega a la caja de ese día", () => {
    montar();
    cambiar("2026-12-01");
    expect(router.push).toHaveBeenCalledWith("/caja?fecha=2026-12-01");
  });

  it.each(["", "0202-12-01", "1900-01-01"])("%j (vacía o a medio escribir) no navega", (valor) => {
    montar();
    cambiar(valor);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("Ver navega a la fecha del campo", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Ver" }));
    expect(router.push).toHaveBeenCalledWith("/caja?fecha=2026-12-10");
  });

  it("Hoy vuelve a /caja y pone la fecha de hoy", () => {
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Hoy" }));
    expect(router.push).toHaveBeenCalledWith("/caja");
    expect(screen.getByLabelText<HTMLInputElement>("Fecha").value).toBe("2026-12-16");
  });

  it("estando en hoy no aparece el botón Hoy", () => {
    montar("2026-12-16");
    expect(screen.queryByRole("button", { name: "Hoy" })).toBeNull();
  });
});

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

describe("SeccionAviso", () => {
  it.each([null, detalle({ estado: "recibido" })])("no muestra nada con %j", async (fila) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(fila);
    expect(await SeccionAviso({ pedidoId: 5 })).toBeNull();
  });

  it("listo con teléfono: link a WhatsApp", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle());
    render((await SeccionAviso({ pedidoId: 5 })) as ReactElement);
    expect(obtenerPedidoDetalle).toHaveBeenCalledWith(1, 5);
    expect(screen.getByRole("link", { name: "Avisarle que está lista" }).getAttribute("href")).toMatch(/^https:\/\/wa\.me\/5491123456789\?text=/);
  });

  it("listo sin teléfono: explica por qué no", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ clienteTelefono: null }));
    render((await SeccionAviso({ pedidoId: 5 })) as ReactElement);
    screen.getByText("No se le puede avisar: el cliente no dejó teléfono");
  });
});

describe("SeccionEstado", () => {
  it("pedido inexistente: nada", async () => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(null);
    expect(await SeccionEstado({ pedidoId: 5 })).toBeNull();
    expect(saldoDePedido).not.toHaveBeenCalled();
  });

  it.each([
    ["listo", expect.stringMatching(/^https:\/\/wa\.me\//)],
    ["recibido", null],
  ] as const)("%s pasa saldo, pagos vigentes y aviso a los controles", async (estado, avisoHref) => {
    vi.mocked(obtenerPedidoDetalle).mockResolvedValue(detalle({ estado }));
    vi.mocked(saldoDePedido).mockResolvedValue(3000);
    vi.mocked(obtenerTienePagosVigentes).mockResolvedValue(true);
    const el = (await SeccionEstado({ pedidoId: 5 })) as ReactElement;
    expect(el.type).toBe(ControlesEstado);
    expect(el.props).toEqual({ pedidoId: 5, estado, saldo: 3000, tienePagosVigentes: true, avisoHref, cliente: "Ana" });
  });
});

describe("SeccionPagos", () => {
  const pago = (p: Partial<PagoItem> = {}): PagoItem => ({
    id: 9,
    monto: 3000,
    medio: "efectivo",
    createdAt: new Date("2026-12-16T15:30:00Z"),
    anuladoAt: null,
    ...p,
  });

  it("sin pagos lo dice", async () => {
    render(await SeccionPagos({ pedidoId: 5, pagos: [] }));
    screen.getByText("Todavía no pagó nada.");
  });

  it("sin lista recibida la busca para el lavadero de la sesión", async () => {
    vi.mocked(obtenerPagosDePedido).mockResolvedValue([]);
    await SeccionPagos({ pedidoId: 5 });
    expect(obtenerPagosDePedido).toHaveBeenCalledWith(1, 5);
  });

  it("un pago vigente muestra monto, medio, hora argentina y Anular", async () => {
    render(await SeccionPagos({ pedidoId: 5, pagos: [pago()] }));
    const item = screen.getByRole("listitem");
    expect(item.textContent).toContain("$3.000 · Efectivo");
    expect(item.textContent).toMatch(/16\/12\/2026.*12:30/);
    screen.getByRole("button", { name: "Anular 5/9" });
    expect(item.textContent).not.toContain("Anulado el");
  });

  it.each(["transferencia", "mercado_pago"] as const)(
    "un pago con medio %s se muestra como Transferencia / Mercado Pago",
    async (medio) => {
      render(await SeccionPagos({ pedidoId: 5, pagos: [pago({ medio })] }));
      expect(screen.getByRole("listitem").textContent).toContain("$3.000 · Transferencia / Mercado Pago");
    },
  );

  it("un pago anulado va tachado, con su fecha de anulación y sin botón", async () => {
    render(await SeccionPagos({
      pedidoId: 5,
      pagos: [pago({ medio: "mercado_pago", anuladoAt: new Date("2026-12-17T01:05:00Z") })],
    }));
    expect(screen.getByText(/Transferencia \/ Mercado Pago/).className).toContain("line-through");
    expect(screen.getByRole("listitem").textContent).toMatch(/Anulado el 16\/12\/2026.*22:05/);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
