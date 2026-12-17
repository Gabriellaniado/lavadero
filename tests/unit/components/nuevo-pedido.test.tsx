// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearPedidoAction } from "@/app/(app)/pedidos/nuevo/actions";
import { FormularioNuevoPedido } from "@/app/(app)/pedidos/nuevo/FormularioNuevoPedido";

vi.mock("@/app/(app)/pedidos/nuevo/actions", () => ({
  crearPedidoAction: vi.fn(),
}));

const campo = (label: RegExp | string) => screen.getByLabelText<HTMLInputElement>(label);
const tel = () => campo(/Teléfono/);
const escribir = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });
const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};
const enviado = (i: number) =>
  Object.fromEntries(vi.mocked(crearPedidoAction).mock.calls[i][1].entries());

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("alta sin verificación", () => {
  it("escribir el teléfono no busca ni sugiere nada, ni toca el nombre", async () => {
    vi.useFakeTimers();
    render(<FormularioNuevoPedido />);
    escribir(tel(), "1123456789");
    await act(async () => {
      fireEvent.blur(tel());
    });
    expect(screen.queryByText("Buscando cliente...")).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(campo("Nombre").value).toBe("");
    expect(screen.queryByText(/Cliente encontrado/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Usar nombre" })).toBeNull();
    expect(crearPedidoAction).not.toHaveBeenCalled();
  });
});

describe("guardar", () => {
  it("muestra los campos en orden: Nombre, Teléfono, Total, Seña", () => {
    const { container } = render(<FormularioNuevoPedido />);
    const campos = Array.from(container.querySelectorAll("input")).map((i) => i.name);
    expect(campos).toEqual(["nombre", "telefono", "total", "senia"]);
  });

  const completar = () => {
    escribir(tel(), "1123456789");
    escribir(campo("Nombre"), "Carla");
    escribir(campo("Total ($)"), "5.000");
  };

  it("envía teléfono, nombre y total", async () => {
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: true });
    render(<FormularioNuevoPedido />);
    completar();
    await click("Guardar pedido");
    expect(enviado(0)).toEqual({ telefono: "1123456789", nombre: "Carla", total: "5.000", senia: "" });
  });

  it("deshabilita el botón mientras guarda", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(crearPedidoAction).mockReturnValue(new Promise((r) => (resolver = r)));
    render(<FormularioNuevoPedido />);
    completar();
    await click("Guardar pedido");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Guardando..." }).disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
  });

  it("muestra el mensaje de un error de negocio", async () => {
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: false, codigo: "DATOS_INVALIDOS", mensaje: "Revisá el total" });
    render(<FormularioNuevoPedido />);
    completar();
    await click("Guardar pedido");
    expect(screen.getByRole("alert").textContent).toBe("Revisá el total");
  });
});


describe("seña", () => {
  const senia = () => campo(/^Seña \(\$\)\s*\(opcional\)$/);
  const medios = ["Efectivo", "Transferencia / Mercado Pago", "Tarjeta"];
  const radio = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name });

  it("el campo se llama senia", () => {
    render(<FormularioNuevoPedido />);
    expect(senia().name).toBe("senia");
  });

  it("sin nada escrito no se muestran los medios", () => {
    render(<FormularioNuevoPedido />);
    senia();
    expect(screen.queryAllByRole("radio", { hidden: true })).toHaveLength(0);
  });

  it("al escribir aparecen los tres medios, ninguno preseleccionado", () => {
    render(<FormularioNuevoPedido />);
    escribir(senia(), "3.000");
    const radios = medios.map(radio);
    expect(screen.getAllByRole("radio")).toEqual(radios);
    expect(radios.map((r) => r.name)).toEqual(["medio", "medio", "medio"]);
    expect(radios.map((r) => r.value)).toEqual(["efectivo", "transferencia", "tarjeta"]);
    expect(radios.some((r) => r.checked)).toBe(false);
  });

  it("al borrar la seña desaparecen y no se envía el medio", async () => {
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: true });
    render(<FormularioNuevoPedido />);
    escribir(campo("Nombre"), "Carla");
    escribir(campo("Total ($)"), "5.000");
    escribir(senia(), "3.000");
    fireEvent.click(radio("Efectivo"));
    escribir(senia(), "");
    expect(screen.queryAllByRole("radio", { hidden: true })).toHaveLength(0);
    await click("Guardar pedido");
    expect(enviado(0)).toEqual({ telefono: "", nombre: "Carla", total: "5.000", senia: "" });
  });

  it("envía la seña con el medio elegido", async () => {
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: true });
    render(<FormularioNuevoPedido />);
    escribir(campo("Nombre"), "Carla");
    escribir(campo("Total ($)"), "5.000");
    escribir(senia(), "2.000");
    fireEvent.click(radio("Transferencia / Mercado Pago"));
    await click("Guardar pedido");
    expect(enviado(0)).toEqual({ telefono: "", nombre: "Carla", total: "5.000", senia: "2.000", medio: "transferencia" });
  });

  it("ante un error conserva lo escrito y el medio elegido", async () => {
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: false, codigo: "SUPERA_SALDO", mensaje: "Supera" });
    render(<FormularioNuevoPedido />);
    escribir(tel(), "1123456789");
    escribir(campo("Nombre"), "Carla");
    escribir(campo("Total ($)"), "5.000");
    escribir(senia(), "4.000");
    fireEvent.click(radio("Tarjeta"));
    await click("Guardar pedido");
    expect(screen.getByRole("alert").textContent).toBe("Supera");
    expect([campo("Nombre").value, tel().value, campo("Total ($)").value, senia().value]).toEqual(["Carla", "1123456789", "5.000", "4.000"]);
    expect(medios.map((m) => radio(m).checked)).toEqual([false, false, true]);
  });
});

const descripcion = (el: Element) =>
  (el.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");

describe("seña mayor al total", () => {
  const aviso = "La seña no puede ser mayor que el total.";
  const senia = () => campo(/^Seña \(\$\)/);

  it("avisa mientras se escribe, junto al campo y sin enviar", () => {
    render(<FormularioNuevoPedido />);
    escribir(campo("Total ($)"), "5.000");
    escribir(senia(), "6.000");
    screen.getByText(aviso);
    expect(descripcion(senia())).toContain(aviso);
    expect(crearPedidoAction).not.toHaveBeenCalled();
  });

  it("se va al corregir la seña o el total", () => {
    render(<FormularioNuevoPedido />);
    escribir(campo("Total ($)"), "5.000");
    escribir(senia(), "6.000");
    escribir(senia(), "4.000");
    expect(screen.queryByText(aviso)).toBeNull();
    escribir(campo("Total ($)"), "3.000");
    screen.getByText(aviso);
    escribir(campo("Total ($)"), "8.000");
    expect(screen.queryByText(aviso)).toBeNull();
  });

  it.each([
    ["5.000", "5.000"],
    ["5.000", ""],
    ["5.000", "abc"],
    ["", "3.000"],
    ["abc", "3.000"],
  ])("total %j y seña %j: sin aviso", (total, valor) => {
    render(<FormularioNuevoPedido />);
    escribir(campo("Total ($)"), total);
    escribir(senia(), valor);
    expect(screen.queryByText(aviso)).toBeNull();
  });
});

describe("errores junto al campo", () => {
  const error = (campoError: string, mensaje: string) =>
    vi.mocked(crearPedidoAction).mockResolvedValue({
      ok: false,
      codigo: "DATOS_INVALIDOS",
      campo: campoError,
      mensaje,
    } as never);

  it.each([
    ["nombre", "Nombre", "Escribí el nombre del cliente."],
    ["telefono", /Teléfono/, "Revisá el teléfono, por ejemplo 11 2345-6789."],
    ["total", "Total ($)", "Escribí el total sólo con números, por ejemplo 5.000."],
    ["senia", /^Seña \(\$\)/, "Escribí la seña sólo con números, por ejemplo 3.000."],
  ])("error en %s", async (nombreCampo, label, mensaje) => {
    error(nombreCampo, mensaje);
    const { container } = render(<FormularioNuevoPedido />);
    await click("Guardar pedido");
    expect(screen.getByRole("alert").textContent).toBe(mensaje);
    const input = campo(label);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(descripcion(input)).toContain(mensaje);
    const otros = Array.from(container.querySelectorAll("input")).filter((i) => i !== input);
    expect(otros.filter((i) => i.getAttribute("aria-invalid") === "true")).toEqual([]);
  });

  it("seña sin medio: el aviso va con los medios de pago", async () => {
    error("medio", "Elegí cómo te pagó.");
    render(<FormularioNuevoPedido />);
    escribir(campo(/^Seña \(\$\)/), "3.000");
    await click("Guardar pedido");
    const alerta = screen.getByRole("alert");
    expect(alerta.textContent).toBe("Elegí cómo te pagó.");
    const grupo = screen.getByRole("group", { name: "¿Cómo pagó la seña?" });
    expect(grupo.contains(alerta) || descripcion(grupo).includes("Elegí cómo te pagó.")).toBe(true);
  });

  it("el formulario es noValidate: los mensajes son los nuestros y no los del navegador", () => {
    const { container } = render(<FormularioNuevoPedido />);
    expect(container.querySelector("form")!.noValidate).toBe(true);
  });
});

describe("autocompletado", () => {
  it.each(["Nombre", /Teléfono/])("%s tiene autocomplete off", (label) => {
    render(<FormularioNuevoPedido />);
    expect(campo(label).getAttribute("autocomplete")).toBe("off");
  });
});
