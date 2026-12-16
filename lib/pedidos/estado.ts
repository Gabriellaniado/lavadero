import { and, eq, isNull } from "drizzle-orm";
import type { Db } from "@/db/client";
import { pagos, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { saldoDePedido } from "@/lib/saldo";

export async function marcarListo(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [pedido] = await tx
      .select({ id: pedidos.id, estado: pedidos.estado })
      .from(pedidos)
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)))
      .for("update");

    if (!pedido) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    if (pedido.estado !== "recibido") {
      throw new ErrorDominio("TRANSICION_INVALIDA");
    }

    await tx
      .update(pedidos)
      .set({ estado: "listo" })
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));
  });
}

export async function entregar(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [pedido] = await tx
      .select({ id: pedidos.id, estado: pedidos.estado })
      .from(pedidos)
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)))
      .for("update");

    if (!pedido) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    if (pedido.estado !== "listo") {
      throw new ErrorDominio("TRANSICION_INVALIDA");
    }

    const saldo = await saldoDePedido(tx, lavaderoId, pedidoId);
    if (saldo > 0) {
      throw new ErrorDominio("SALDO_PENDIENTE");
    }

    await tx
      .update(pedidos)
      .set({ estado: "entregado" })
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));
  });
}

export async function cancelar(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [pedido] = await tx
      .select({ id: pedidos.id, estado: pedidos.estado })
      .from(pedidos)
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)))
      .for("update");

    if (!pedido) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    if (pedido.estado !== "recibido" && pedido.estado !== "listo") {
      throw new ErrorDominio("TRANSICION_INVALIDA");
    }

    const [pagoVigente] = await tx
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

    if (pagoVigente) {
      throw new ErrorDominio("TIENE_PAGOS");
    }

    await tx
      .update(pedidos)
      .set({ estado: "cancelado" })
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));
  });
}
