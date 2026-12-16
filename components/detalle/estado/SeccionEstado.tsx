import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db/client";
import { type Estado, pagos, pedidos } from "@/db/schema";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";
import { ControlesEstado } from "./ControlesEstado";

const ETIQUETA_ESTADO: Record<Estado, string> = {
  recibido: "Recibido",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

const ESTILO_ESTADO: Record<Estado, string> = {
  recibido: "bg-amber-100 text-amber-900",
  listo: "bg-sky-100 text-sky-900",
  entregado: "bg-emerald-100 text-emerald-900",
  cancelado: "bg-neutral-200 text-neutral-700",
};

export async function SeccionEstado({ pedidoId }: { pedidoId: number }) {
  const lavaderoId = await requireLavaderoId();
  const db = getDb();

  const [pedido] = await db
    .select({
      id: pedidos.id,
      estado: pedidos.estado,
    })
    .from(pedidos)
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  if (!pedido) {
    return null;
  }

  const saldo =
    pedido.estado === "listo"
      ? await saldoDePedido(db, lavaderoId, pedidoId)
      : 0;

  const [pagoVigente] =
    pedido.estado === "recibido" || pedido.estado === "listo"
      ? await db
          .select({ id: pagos.id })
          .from(pagos)
          .where(
            and(
              eq(pagos.pedidoId, pedidoId),
              eq(pagos.lavaderoId, lavaderoId),
              isNull(pagos.anuladoAt),
            ),
          )
          .limit(1)
      : [];

  const tienePagosVigentes = Boolean(pagoVigente);

  return (
    <section
      aria-labelledby="seccion-estado-titulo"
      className="space-y-3 rounded-lg border border-neutral-200 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="seccion-estado-titulo"
          className="text-sm font-medium text-neutral-700"
        >
          Estado
        </h2>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${ESTILO_ESTADO[pedido.estado]}`}
        >
          {ETIQUETA_ESTADO[pedido.estado]}
        </span>
      </div>

      <ControlesEstado
        pedidoId={pedido.id}
        estado={pedido.estado}
        saldo={saldo}
        tienePagosVigentes={tienePagosVigentes}
      />
    </section>
  );
}
