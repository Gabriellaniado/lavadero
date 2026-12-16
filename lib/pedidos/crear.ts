import type { Db } from "@/db/client";

export async function crearPedido(
  _db: Db,
  _lavaderoId: number,
  _datos: { nombre: string; telefono?: string; total: number },
): Promise<{ id: number; numero: number }> {
  throw new Error("no implementado");
}

export async function buscarClientePorTelefono(
  _db: Db,
  _lavaderoId: number,
  _telefono: string,
): Promise<{ id: number; nombre: string } | null> {
  throw new Error("no implementado");
}
