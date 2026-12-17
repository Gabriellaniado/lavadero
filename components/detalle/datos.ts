import { and, asc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  clientes,
  type Estado,
  lavaderos,
  type Medio,
  pagos,
  pedidos,
} from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { saldoDePedido } from "@/lib/saldo";

const MAX_INT4 = 2147483647;

export type PedidoDetalle = {
  id: number;
  numero: number;
  total: number;
  estado: Estado;
  clienteNombre: string;
  clienteTelefono: string | null;
  lavaderoNombre: string;
  createdAt: Date;
};

export type PagoItem = {
  id: number;
  monto: number;
  medio: Medio;
  createdAt: Date;
  anuladoAt: Date | null;
};

export function parsearPedidoId(id: string): number | null {
  const pedidoId = Number(id);
  if (!Number.isInteger(pedidoId) || pedidoId <= 0 || pedidoId > MAX_INT4) {
    return null;
  }
  return pedidoId;
}

export async function obtenerPedidoDetalle(
  lavaderoId: number,
  pedidoId: number,
): Promise<PedidoDetalle | null> {
  const db = getDb();
  const [fila] = await db
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      total: pedidos.total,
      estado: pedidos.estado,
      clienteNombre: clientes.nombre,
      clienteTelefono: clientes.telefono,
      lavaderoNombre: lavaderos.nombre,
      createdAt: pedidos.createdAt,
    })
    .from(pedidos)
    .innerJoin(
      clientes,
      and(
        eq(pedidos.clienteId, clientes.id),
        eq(clientes.lavaderoId, lavaderoId),
      ),
    )
    .innerJoin(lavaderos, eq(pedidos.lavaderoId, lavaderos.id))
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  return fila ?? null;
}

export async function obtenerTienePagosVigentes(
  lavaderoId: number,
  pedidoId: number,
): Promise<boolean> {
  const db = getDb();
  const [pagoVigente] = await db
    .select({ id: pagos.id })
    .from(pagos)
    .where(
      and(
        eq(pagos.pedidoId, pedidoId),
        eq(pagos.lavaderoId, lavaderoId),
        isNull(pagos.anuladoAt),
      ),
    )
    .limit(1);

  return Boolean(pagoVigente);
}

export async function obtenerPagosDePedido(
  lavaderoId: number,
  pedidoId: number,
): Promise<PagoItem[]> {
  const db = getDb();
  return db
    .select({
      id: pagos.id,
      monto: pagos.monto,
      medio: pagos.medio,
      createdAt: pagos.createdAt,
      anuladoAt: pagos.anuladoAt,
    })
    .from(pagos)
    .where(and(eq(pagos.pedidoId, pedidoId), eq(pagos.lavaderoId, lavaderoId)))
    .orderBy(asc(pagos.createdAt), asc(pagos.id));
}

export async function obtenerSaldoDePedido(
  lavaderoId: number,
  pedidoId: number,
): Promise<number | null> {
  try {
    return await saldoDePedido(getDb(), lavaderoId, pedidoId);
  } catch (err) {
    if (err instanceof ErrorDominio && err.codigo === "NO_ENCONTRADO") {
      return null;
    }
    throw err;
  }
}
