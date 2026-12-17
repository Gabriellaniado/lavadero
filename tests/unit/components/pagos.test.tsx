// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  anularPagoAction,
  registrarPagoAction,
} from "@/components/detalle/pagos/actions";
import { BotonAnularPago } from "@/components/detalle/pagos/BotonAnularPago";
import { FormularioPago } from "@/components/detalle/pagos/FormularioPago";
import { ERROR_RED } from "@/components/detalle/formato";

const { router } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/detalle/pagos/actions", () => ({
  anularPagoAction: vi.fn(),
  registrarPagoAction: vi.fn(),
}));

const click = async (rol: "button" | "radio", nombre: string | RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole(rol, { name: nombre }));
  });
};
const boton = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });
const radio = (name: RegExp | string) => screen.getByRole<HTMLInputElement>("radio", { name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(registrarPagoAction).mockResolvedValue({ ok: true });
  vi.mocked(anularPagoAction).mockResolvedValue({ ok: true });
});

describe("FormularioPago", () => {
  const montar = () => render(<FormularioPago pedidoId={4} saldo={5000} />);

  it("arranca en Pagó todo y sin ningún medio elegido, sin campo de monto", () => {
    montar();
    expect(radio(/Pagó todo/).checked).toBe(true);
    for (const m of ["Efectivo", "Transferencia / Mercado Pago", "Tarjeta"]) {
      expect(radio(m).checked).toBe(false);
    }
    expect(screen.queryByLabelText("¿Cuánto pagó?")).toBeNull();
    expect(screen.getByRole("radio", { name: /Pagó todo.*\$5\.000/ })).toBeTruthy();
  });

  const volvioCon = (cobrado: string, medio: string) =>
    expect(router.replace).toHaveBeenCalledWith(`/pedidos/4?cobrado=${cobrado}&medio=${medio}`);

  it("Pagó todo cobra el saldo entero y vuelve al pedido con el aviso", async () => {
    montar();
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledWith(4, { monto: "5000", medio: "efectivo" });
    volvioCon("5000", "efectivo");
  });

  it.each(["todo", "parte"])("sin medio elegido (%s) no guarda y avisa", async (modo) => {
    montar();
    if (modo === "parte") {
      await click("radio", "Pagó una parte");
      fireEvent.change(screen.getByLabelText("¿Cuánto pagó?"), { target: { value: "3.000" } });
    }
    await click("button", "Guardar pago");
    expect(screen.getByRole("alert").textContent).toBe("Elegí cómo te pagó.");
    expect(registrarPagoAction).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();

    await click("radio", "Tarjeta");
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledOnce();
  });

  it("muestra tres medios de pago: Efectivo, Transferencia / Mercado Pago y Tarjeta", () => {
    montar();
    const medios = screen
      .getAllByRole<HTMLInputElement>("radio")
      .filter((r) => r.name === "medio");
    expect(medios.map((r) => r.value)).toEqual(["efectivo", "transferencia", "tarjeta"]);
    expect(radio("Efectivo")).toBeTruthy();
    expect(radio("Transferencia / Mercado Pago")).toBeTruthy();
    expect(radio("Tarjeta")).toBeTruthy();
  });

  it.each([
    ["Transferencia / Mercado Pago", "transferencia"],
    ["Tarjeta", "tarjeta"],
  ])("envía el medio %s", async (etiqueta, medio) => {
    montar();
    await click("radio", etiqueta);
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledWith(4, { monto: "5000", medio });
  });

  it("Pagó una parte muestra el campo numérico enfocado y envía lo escrito", async () => {
    montar();
    await click("radio", "Pagó una parte");
    const input = screen.getByLabelText<HTMLInputElement>("¿Cuánto pagó?");
    expect(document.activeElement).toBe(input);
    expect(input.inputMode || input.getAttribute("inputmode")).toBe("numeric");
    fireEvent.change(input, { target: { value: "$3.000" } });
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledWith(4, { monto: "$3.000", medio: "efectivo" });
    volvioCon("3000", "efectivo");
  });

  it("volver a Pagó todo oculta el campo y cobra el saldo, no lo escrito", async () => {
    montar();
    await click("radio", "Pagó una parte");
    fireEvent.change(screen.getByLabelText("¿Cuánto pagó?"), { target: { value: "100" } });
    await click("radio", /Pagó todo/);
    expect(screen.queryByLabelText("¿Cuánto pagó?")).toBeNull();
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledWith(4, { monto: "5000", medio: "efectivo" });
  });

  it("doble submit en el mismo tick registra un solo pago", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(registrarPagoAction).mockReturnValue(new Promise((r) => (resolver = r)));
    const { container } = montar();
    await click("radio", "Efectivo");
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });
    fireEvent.submit(form);
    expect(registrarPagoAction).toHaveBeenCalledTimes(1);
    expect(boton("Guardando...").disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
    expect(router.replace).toHaveBeenCalledOnce();
  });

  it("después de guardar bien no se puede volver a enviar", async () => {
    const { container } = montar();
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    await act(async () => {
      fireEvent.submit(container.querySelector("form")!);
    });
    expect(registrarPagoAction).toHaveBeenCalledTimes(1);
  });

  it("error de negocio: muestra el mensaje, refresca, no navega y deja reintentar", async () => {
    vi.mocked(registrarPagoAction).mockResolvedValueOnce({ ok: false, codigo: "SUPERA_SALDO", mensaje: "Es mucho" });
    montar();
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    expect(screen.getByRole("alert").textContent).toBe("Es mucho");
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.replace).not.toHaveBeenCalled();
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledTimes(2);
  });

  it("corte de red: avisa que revise el historial, refresca, no navega y deja reintentar", async () => {
    vi.mocked(registrarPagoAction).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    montar();
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    expect(screen.getByRole("alert").textContent).toBe(ERROR_RED);
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.replace).not.toHaveBeenCalled();
    await click("button", "Guardar pago");
    expect(registrarPagoAction).toHaveBeenCalledTimes(2);
    volvioCon("5000", "efectivo");
  });

  it.each(["Pagó una parte", /Pagó todo/])("cambiar de opción (%s) borra el error", async (opcion) => {
    vi.mocked(registrarPagoAction).mockRejectedValue(new Error("x"));
    montar();
    if (opcion instanceof RegExp) await click("radio", "Pagó una parte");
    await click("radio", "Efectivo");
    await click("button", "Guardar pago");
    screen.getByRole("alert");
    await click("radio", opcion);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("BotonAnularPago", () => {
  const montar = () => render(<BotonAnularPago pedidoId={4} pagoId={9} />);

  it("Anular pide confirmación y no llama a la action", async () => {
    montar();
    await click("button", "Anular");
    screen.getByText("¿Seguro que querés anular este pago?");
    expect(anularPagoAction).not.toHaveBeenCalled();
  });

  it("H23: Cancelar va a la izquierda y Confirmar a la derecha", async () => {
    montar();
    await click("button", "Anular");
    const orden = screen.getAllByRole("button").map((b) => b.textContent);
    expect(orden.filter((t) => t === "Cancelar" || t === "Confirmar")).toEqual(["Cancelar", "Confirmar"]);
  });

  it("Cancelar cierra la confirmación sin anular", async () => {
    montar();
    await click("button", "Anular");
    await click("button", "Cancelar");
    boton("Anular");
    expect(anularPagoAction).not.toHaveBeenCalled();
  });

  it("Confirmar anula ese pago y refresca", async () => {
    montar();
    await click("button", "Anular");
    await click("button", "Confirmar");
    expect(anularPagoAction).toHaveBeenCalledWith(4, 9);
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("mientras anula, los dos botones quedan deshabilitados", async () => {
    let resolver!: (v: { ok: true }) => void;
    vi.mocked(anularPagoAction).mockReturnValue(new Promise((r) => (resolver = r)));
    montar();
    await click("button", "Anular");
    await click("button", "Confirmar");
    expect(boton("Anulando...").disabled).toBe(true);
    expect(boton("Cancelar").disabled).toBe(true);
    await act(async () => resolver({ ok: true }));
  });

  it.each([
    ["error de negocio", () => vi.mocked(anularPagoAction).mockResolvedValue({ ok: false, codigo: "YA_ANULADO", mensaje: "Ya estaba" }), "Ya estaba"],
    ["corte de red", () => vi.mocked(anularPagoAction).mockRejectedValue(new Error("x")), ERROR_RED],
  ])("%s: muestra el mensaje, cierra la confirmación y refresca", async (_caso, preparar, mensaje) => {
    preparar();
    montar();
    await click("button", "Anular");
    await click("button", "Confirmar");
    expect(screen.getByRole("alert").textContent).toBe(mensaje);
    boton("Anular");
    expect(router.refresh).toHaveBeenCalledOnce();

    await click("button", "Anular");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
