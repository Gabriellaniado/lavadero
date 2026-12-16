import { requireLavaderoId } from "@/lib/session";
import { obtenerPagosDePedido, type PagoItem } from "../datos";
import {
  ETIQUETAS_MEDIO,
  formatearFechaHora,
  formatearPesos,
} from "../formato";
import { BotonAnularPago } from "./BotonAnularPago";

export async function SeccionPagos({
  pedidoId,
  pagos,
}: {
  pedidoId: number;
  pagos?: PagoItem[];
}) {
  const listaPagos =
    pagos ?? (await obtenerPagosDePedido(await requireLavaderoId(), pedidoId));

  if (listaPagos.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-5 py-8 text-center">
        <p className="text-base font-medium text-neutral-600">
          Todavía no pagó nada.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {listaPagos.map((pago) => {
        const anulado = pago.anuladoAt !== null;

        return (
          <li
            key={pago.id}
            className={`space-y-3 rounded-2xl border p-4 ${
              anulado
                ? "border-neutral-200 bg-neutral-50/80"
                : "border-neutral-200 bg-white"
            }`}
          >
            <div className="space-y-1">
              <p
                className={
                  anulado
                    ? "text-lg font-semibold text-neutral-500 tabular-nums line-through"
                    : "text-lg font-semibold text-neutral-900 tabular-nums"
                }
              >
                {formatearPesos(pago.monto)} · {ETIQUETAS_MEDIO[pago.medio]}
              </p>
              <p className="text-sm text-neutral-500 tabular-nums">
                {formatearFechaHora(pago.createdAt)}
              </p>
              {pago.anuladoAt ? (
                <p className="text-sm text-neutral-500 tabular-nums">
                  Anulado el {formatearFechaHora(pago.anuladoAt)}
                </p>
              ) : null}
            </div>

            {!anulado ? (
              <BotonAnularPago pedidoId={pedidoId} pagoId={pago.id} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
