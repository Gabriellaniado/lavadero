import type { Estado } from "@/db/schema";

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  recibido: "Recibido",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};
