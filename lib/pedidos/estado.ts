import type { Db } from "@/db/client";

export async function marcarListo(
  _db: Db,
  _lavaderoId: number,
  _pedidoId: number,
): Promise<void> {
  throw new Error("no implementado");
}

export async function entregar(
  _db: Db,
  _lavaderoId: number,
  _pedidoId: number,
): Promise<void> {
  throw new Error("no implementado");
}

export async function cancelar(
  _db: Db,
  _lavaderoId: number,
  _pedidoId: number,
): Promise<void> {
  throw new Error("no implementado");
}
