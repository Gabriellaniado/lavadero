import type { Medio } from "@/db/schema";

export const ERROR_RED =
  "No se pudo confirmar; revisá el historial antes de reintentar";

export const ETIQUETAS_MEDIO: Record<Medio, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia / Mercado Pago",
  mercado_pago: "Transferencia / Mercado Pago",
  tarjeta: "Tarjeta",
};

const formatoPesos = new Intl.NumberFormat("es-AR");

const formatoFechaHoraAr = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatearPesos(monto: number): string {
  return `$${formatoPesos.format(monto)}`;
}

export function formatearFechaHora(fecha: Date): string {
  return formatoFechaHoraAr.format(fecha);
}
