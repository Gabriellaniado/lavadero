import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { type Medio, pagos, pedidos } from "@/db/schema";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";
import { BotonAnularPago } from "./BotonAnularPago";
import { FormularioPago } from "./FormularioPago";

const ETIQUETAS_MEDIO: Record<Medio, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  mercado_pago: "Mercado Pago",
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

function formatearPesos(monto: number): string {
  return `$${formatoPesos.format(monto)}`;
}

function formatearFechaHora(fecha: Date): string {
  return formatoFechaHoraAr.format(fecha);
}

export async function SeccionPagos({ pedidoId }: { pedidoId: number }) {
  const lavaderoId = await requireLavaderoId();
  const db = getDb();

  const [pedido] = await db
    .select({
      id: pedidos.id,
      total: pedidos.total,
      estado: pedidos.estado,
    })
    .from(pedidos)
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  if (!pedido) {
    return null;
  }

  const saldo = await saldoDePedido(db, lavaderoId, pedidoId);

  const listaPagos = await db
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

  return (
    <section
      aria-labelledby="titulo-pagos"
      className="space-y-4 rounded-lg border border-neutral-200 p-4"
    >
      <div className="flex items-center justify-between">
        <h2 id="titulo-pagos" className="text-base font-semibold">
          Pagos
        </h2>
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-md bg-neutral-50 p-3 text-sm">
        <div>
          <dt className="text-xs text-neutral-500">Total</dt>
          <dd className="font-semibold text-neutral-900">
            {formatearPesos(pedido.total)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Saldo</dt>
          <dd
            className={
              saldo > 0
                ? "font-semibold text-amber-700"
                : "font-semibold text-emerald-700"
            }
          >
            {formatearPesos(saldo)}
          </dd>
        </div>
      </dl>

      {pedido.estado === "cancelado" ? (
        <p className="text-sm text-neutral-500">
          El pedido está cancelado; no se pueden registrar pagos.
        </p>
      ) : saldo > 0 ? (
        <FormularioPago pedidoId={pedido.id} saldo={saldo} />
      ) : (
        <p className="text-sm font-medium text-emerald-700">Pedido saldado.</p>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-neutral-700">
          Historial de pagos
        </h3>

        {listaPagos.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Todavía no hay pagos registrados.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {listaPagos.map((pago) => {
              const anulado = pago.anuladoAt !== null;

              return (
                <li
                  key={pago.id}
                  className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p
                      className={
                        anulado
                          ? "text-sm font-medium text-neutral-400 line-through"
                          : "text-sm font-medium text-neutral-900"
                      }
                    >
                      {formatearPesos(pago.monto)} ·{" "}
                      {ETIQUETAS_MEDIO[pago.medio]}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {formatearFechaHora(pago.createdAt)}
                    </p>
                    {pago.anuladoAt ? (
                      <p className="text-xs text-neutral-500">
                        Anulado el {formatearFechaHora(pago.anuladoAt)}
                      </p>
                    ) : null}
                  </div>

                  {!anulado ? (
                    <BotonAnularPago pedidoId={pedido.id} pagoId={pago.id} />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
