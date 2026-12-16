import type { Db } from "@/db/client";
import type { Medio } from "@/db/schema";

export async function registrarPago(
  _db: Db,
  _lavaderoId: number,
  _pedidoId: number,
  _datos: { monto: number; medio: Medio },
): Promise<{ id: number }> {
  throw new Error("no implementado");
}

export async function anularPago(
  _db: Db,
  _lavaderoId: number,
  _pagoId: number,
): Promise<void> {
  throw new Error("no implementado");
}
