// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";

vi.mock("next/link", () => ({
  default: (props: ComponentProps<"a">) => <a {...props} />,
}));

it("la página no encontrada habla en castellano y vuelve a los pedidos", () => {
  render(<NotFound />);
  screen.getByText("No encontramos esta página.");
  expect(screen.getByRole("link", { name: "Volver a los pedidos" }).getAttribute("href")).toBe("/pedidos");
});
