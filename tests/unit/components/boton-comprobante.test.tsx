// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";

const WA = "https://wa.me/5491123456789?text=hola";

describe("BotonComprobante", () => {
  it("con href abre WhatsApp en pestaña nueva, con el logo", () => {
    render(<BotonComprobante href={WA} numero={42} />);
    const link = screen.getByRole("link", { name: "Mandarle el comprobante" });
    expect(link.getAttribute("href")).toBe(WA);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByText(/Sin teléfono/)).toBeNull();
  });

  it.each([
    [undefined, "boton"],
    ["boton", "boton"],
    ["link", "link"],
  ] as const)("con variante %s expone data-variante=%s", (variante, esperada) => {
    render(<BotonComprobante href={WA} numero={42} variante={variante} />);
    expect(screen.getByRole("link").getAttribute("data-variante")).toBe(esperada);
  });

  it("sin href no hay botón y dice qué hacer, con el número del pedido", () => {
    const { container } = render(<BotonComprobante href={null} numero={42} />);
    expect(container.querySelector("a, button")).toBeNull();
    expect(container.textContent).toBe(
      "Sin teléfono: anotale el #42 en un papelito para que retire.",
    );
  });
});
