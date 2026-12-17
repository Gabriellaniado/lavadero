// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";

const WA = "https://wa.me/5491123456789?text=hola";

const { router } = vi.hoisted(() => ({ router: { push: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("BotonComprobante", () => {
  beforeEach(() => {
    router.push.mockClear();
  });

  it.each(["boton", "link"] as const)(
    "H24: tocar la variante %s deja abrir WhatsApp y vuelve a /pedidos",
    (variante) => {
      render(<BotonComprobante href={WA} numero={42} variante={variante} />);
      const link = screen.getByRole("link", { name: "Mandarle el comprobante" });
      // fireEvent devuelve false si alguien llamó a preventDefault.
      expect(fireEvent.click(link)).toBe(true);
      expect(router.push).toHaveBeenCalledExactlyOnceWith("/pedidos");
    },
  );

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
    fireEvent.click(container.firstElementChild!);
    expect(router.push).not.toHaveBeenCalled();
    expect(container.textContent).toBe(
      "Sin teléfono: anotale el #42 en un papelito para que retire.",
    );
  });
});
