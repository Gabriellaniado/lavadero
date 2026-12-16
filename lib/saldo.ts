import { and, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { pagos, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";

export async function saldoDePedido(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
): Promise<number> {
  const [pedido] = await db
    .select({ total: pedidos.total })
    .from(pedidos)
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  if (!pedido) {
    throw new ErrorDominio("NO_ENCONTRADO");
  }

  const [suma] = await db
    .select({
      pagado: sql<number>`coalesce(sum(${pagos.monto}), 0)::int`,
    })
    .from(pagos)
    .where(
      and(
        eq(pagos.pedidoId, pedidoId),
        eq(pagos.lavaderoId, lavaderoId),
        isNull(pagos.anuladoAt),
      ),
    );

  return pedido.total - Number(suma?.pagado ?? 0);
}
