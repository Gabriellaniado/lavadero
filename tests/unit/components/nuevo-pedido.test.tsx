// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buscarClienteAction,
  crearPedidoAction,
} from "@/app/(app)/pedidos/nuevo/actions";
import { FormularioNuevoPedido } from "@/app/(app)/pedidos/nuevo/FormularioNuevoPedido";

vi.mock("@/app/(app)/pedidos/nuevo/actions", () => ({
  buscarClienteAction: vi.fn(),
  crearPedidoAction: vi.fn(),
}));

const ANA = { id: 3, nombre: "Ana" };
const campo = (label: RegExp | string) => screen.getByLabelText<HTMLInputElement>(label);
const tel = () => campo(/Teléfono/);
const escribir = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });
const buscarConBlur = async (valor: string) => {
  escribir(tel(), valor);
  await act(async () => {
    fireEvent.blur(tel());
  });
};
const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};
const enviado = (i: number) =>
  Object.fromEntries(vi.mocked(crearPedidoAction).mock.calls[i][1].entries());

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(buscarClienteAction).mockResolvedValue(null);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("búsqueda de cliente por teléfono", () => {
  it("espera 250 ms y busca una sola vez con el último valor", async () => {
    vi.useFakeTimers();
    render(<FormularioNuevoPedido />);
    escribir(tel(), "11234567");
    await act(() => vi.advanceTimersByTimeAsync(200));
    escribir(tel(), "1123456789");
    await act(() => vi.advanceTimersByTimeAsync(249));
    expect(buscarClienteAction).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(buscarClienteAction).toHaveBeenCalledTimes(1);
    expect(buscarClienteAction).toHaveBeenCalledWith("1123456789");
  });

  it("con menos de 8 caracteres no busca, ni al salir del campo", async () => {
    vi.useFakeTimers();
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1234567");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(buscarClienteAction).not.toHaveBeenCalled();
  });

  it("al salir del campo busca enseguida y cancela el debounce", async () => {
    vi.useFakeTimers();
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    expect(buscarClienteAction).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(buscarClienteAction).toHaveBeenCalledTimes(1);
  });

  it("blur sin timer pendiente también busca", async () => {
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    await act(async () => {
      fireEvent.blur(tel());
    });
    expect(buscarClienteAction).toHaveBeenCalledTimes(2);
  });

  it("muestra Buscando... mientras espera la respuesta", async () => {
    let resolver!: (v: typeof ANA) => void;
    vi.mocked(buscarClienteAction).mockReturnValue(new Promise((r) => (resolver = r)));
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    screen.getByText("Buscando cliente...");
    await act(async () => resolver(ANA));
    expect(screen.queryByText("Buscando cliente...")).toBeNull();
    screen.getByText("Cliente encontrado: Ana");
  });

  it("autocompleta el nombre si está vacío", async () => {
    vi.mocked(buscarClienteAction).mockResolvedValue(ANA);
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    expect(campo("Nombre").value).toBe("Ana");
    expect(screen.queryByRole("button", { name: "Usar nombre" })).toBeNull();
  });

  it("reemplaza un nombre que había autocompletado antes", async () => {
    vi.mocked(buscarClienteAction)
      .mockResolvedValueOnce(ANA)
      .mockResolvedValueOnce({ id: 4, nombre: "Beto" });
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    await buscarConBlur("1198765432");
    expect(campo("Nombre").value).toBe("Beto");
  });

  it("no pisa un nombre escrito a mano; Usar nombre lo reemplaza", async () => {
    vi.mocked(buscarClienteAction).mockResolvedValue(ANA);
    render(<FormularioNuevoPedido />);
    escribir(campo("Nombre"), "Carla");
    await buscarConBlur("1123456789");
    expect(campo("Nombre").value).toBe("Carla");
    await click("Usar nombre");
    expect(campo("Nombre").value).toBe("Ana");
  });

  it("limpia el nombre autocompletado al cambiar a un teléfono desconocido", async () => {
    vi.mocked(buscarClienteAction).mockResolvedValueOnce(ANA).mockResolvedValueOnce(null);
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    expect(campo("Nombre").value).toBe("Ana");
    await buscarConBlur("1198765432");
    expect(screen.queryByText(/Cliente encontrado/)).toBeNull();
    expect(campo("Nombre").value).toBe("");
  });

  it.each([
    ["escrito a mano", false],
    ["editado a mano después de autocompletarse", true],
  ])("con un teléfono desconocido no borra un nombre %s", async (_caso, autocompletarAntes) => {
    if (autocompletarAntes) vi.mocked(buscarClienteAction).mockResolvedValueOnce(ANA);
    render(<FormularioNuevoPedido />);
    if (autocompletarAntes) await buscarConBlur("1123456789");
    escribir(campo("Nombre"), "Carla");
    await buscarConBlur("1198765432");
    expect(campo("Nombre").value).toBe("Carla");
  });

  it("acortar el teléfono quita el cliente encontrado", async () => {
    vi.mocked(buscarClienteAction).mockResolvedValue(ANA);
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    escribir(tel(), "112");
    expect(screen.queryByText(/Cliente encontrado/)).toBeNull();
  });

  it("descarta la respuesta de una búsqueda vieja que llega tarde", async () => {
    let resolverVieja!: (v: typeof ANA) => void;
    vi.mocked(buscarClienteAction)
      .mockReturnValueOnce(new Promise((r) => (resolverVieja = r)))
      .mockResolvedValueOnce({ id: 4, nombre: "Beto" });
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    await buscarConBlur("1198765432");
    await act(async () => resolverVieja(ANA));
    screen.getByText("Cliente encontrado: Beto");
    expect(campo("Nombre").value).toBe("Beto");
  });

  it("si la búsqueda falla, no muestra cliente ni se queda buscando", async () => {
    vi.mocked(buscarClienteAction).mockResolvedValueOnce(ANA).mockRejectedValueOnce(new Error("x"));
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    await buscarConBlur("1198765432");
    expect(screen.queryByText(/Cliente encontrado/)).toBeNull();
    expect(screen.queryByText("Buscando cliente...")).toBeNull();
  });

  it("el fallo de una búsqueda vieja no pisa el resultado de la nueva", async () => {
    let fallarVieja!: (e: Error) => void;
    vi.mocked(buscarClienteAction)
      .mockReturnValueOnce(new Promise((_r, rej) => (fallarVieja = rej)))
      .mockResolvedValueOnce(ANA);
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    await buscarConBlur("1198765432");
    await act(async () => fallarVieja(new Error("x")));
    screen.getByText("Cliente encontrado: Ana");
  });

  it("si el teléfono se acorta antes de que dispare una búsqueda en curso, se descarta", async () => {
    let resolver!: (v: typeof ANA) => void;
    vi.mocked(buscarClienteAction).mockReturnValue(new Promise((r) => (resolver = r)));
    render(<FormularioNuevoPedido />);
    await buscarConBlur("1123456789");
    escribir(tel(), "11");
    await act(async () => resolver(ANA));
    expect(screen.queryByText(/Cliente encontrado/)).toBeNull();
    expect(campo("Nombre").value).toBe("");
  });

  it("desmontar cancela el debounce pendiente", async () => {
    vi.useFakeTimers();
    const { unmount } = render(<FormularioNuevoPedido />);
    escribir(tel(), "1123456789");
    unmount();
    await vi.advanceTimersByTimeAsync(1000);
    expect(buscarClienteAction).not.toHaveBeenCalled();
  });
});

describe("guardar", () => {
  it("muestra los campos en orden: Nombre, Teléfono, Total", () => {
    const { container } = render(<FormularioNuevoPedido />);
    const campos = Array.from(container.querySelectorAll("input")).map((i) => i.name);
    expect(campos).toEqual(["nombre", "telefono", "total"]);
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
    expect(enviado(0)).toEqual({ telefono: "1123456789", nombre: "Carla", total: "5.000" });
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

describe("conflicto de teléfono", () => {
  const conflicto = { ok: false as const, conflictoTelefono: { clienteId: 3, clienteNombre: "Ana" } };

  const provocar = async () => {
    vi.mocked(crearPedidoAction).mockResolvedValueOnce(conflicto);
    render(<FormularioNuevoPedido />);
    escribir(tel(), "1123456789");
    escribir(campo("Nombre"), "Carla");
    escribir(campo("Total ($)"), "5.000");
    await click("Guardar pedido");
  };

  it("pregunta si es la misma persona", async () => {
    await provocar();
    screen.getByText(/Ese teléfono es de Ana/);
    expect(screen.queryByRole("button", { name: "Guardar pedido" })).toBeNull();
  });

  it("Sí reenvía los mismos datos con el id del cliente confirmado", async () => {
    await provocar();
    vi.mocked(crearPedidoAction).mockResolvedValue({ ok: true });
    await click("Sí, es Ana");
    expect(enviado(1)).toEqual({
      telefono: "1123456789",
      nombre: "Carla",
      total: "5.000",
      confirmarClienteId: "3",
    });
  });

  it("mientras confirma, ambos botones quedan deshabilitados", async () => {
    await provocar();
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(crearPedidoAction).mockReturnValue(new Promise((r) => (resolver = r)));
    await click("Sí, es Ana");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Guardando..." }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No, cambiar el teléfono" }).disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
  });

  it("No vuelve al formulario con los datos intactos y el foco en el teléfono, sin guardar", async () => {
    await provocar();
    await click("No, cambiar el teléfono");
    expect(document.activeElement).toBe(tel());
    expect(campo("Nombre").value).toBe("Carla");
    expect(campo("Total ($)").value).toBe("5.000");
    expect(crearPedidoAction).toHaveBeenCalledTimes(1);
  });
});
