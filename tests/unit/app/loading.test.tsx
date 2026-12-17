// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { describe, expect, it } from "vitest";

// Uno por pantalla: un boundary de un segmento padre ya revelado no vuelve a mostrar su fallback.
const rutas = [
  "pedidos",
  "caja",
  "pedidos/[id]",
  "pedidos/[id]/guardado",
  "pedidos/[id]/cobrar",
  "pedidos/[id]/pagos",
];

describe.each(rutas)("app/(app)/%s/loading.tsx", (ruta) => {
  const abrir = async () => {
    // Import dinámico: si falta el archivo, falla este test y no toda la suite.
    const archivo = `../../../app/(app)/${ruta}/loading.tsx`;
    const { default: Loading } = (await import(/* @vite-ignore */ archivo)) as {
      default: ComponentType;
    };
    return render(<Loading />);
  };

  it('tiene role="status" con el texto accesible Cargando...', async () => {
    await abrir();
    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Cargando...");
    expect(status.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("toda animación respeta prefers-reduced-motion", async () => {
    const { container } = await abrir();
    for (const el of container.querySelectorAll("[class]")) {
      const clases = (el.getAttribute("class") ?? "").split(/\s+/);
      const sinGuarda = clases.filter((c) => /^animate-(?!none$)/.test(c));
      if (sinGuarda.length > 0) expect(clases).toContain("motion-reduce:animate-none");
    }
  });
});
