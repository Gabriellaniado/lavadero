import { expect, it } from "vitest";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";

it("los estados tienen un único nombre", () => {
  expect(ETIQUETA_ESTADO).toEqual({
    recibido: "Recibido",
    listo: "Listo",
    entregado: "Entregado",
    cancelado: "Cancelado",
  });
});
