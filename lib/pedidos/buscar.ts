import type { Db } from "@/db/client";
import type { Estado } from "@/db/schema";

export type PedidoResumen = {
  id: number;
  numero: number;
  cliente: string;
  telefono: string | null;
  estado: Estado;
  total: number;
  saldo: number;
  createdAt: Date;
};

export async function listarPedidos(
  _db: Db,
  _lavaderoId: number,
  _filtro?: { estado?: Estado; texto?: string },
): Promise<PedidoResumen[]> {
  throw new Error("no implementado");
}
