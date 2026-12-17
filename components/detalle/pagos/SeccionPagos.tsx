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
      <div className="rounded-tarjeta bg-superficie px-5 py-8 text-center shadow-suave">
        <p className="text-base font-medium text-secundario">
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
            className={`space-y-3 rounded-tarjeta p-4 ${
              anulado
                ? "border border-tinta/10 bg-superficie/60"
                : "bg-superficie shadow-tarjeta"
            }`}
          >
            <div className="space-y-1">
              <p
                className={
                  anulado
                    ? "text-lg font-semibold text-secundario tabular-nums line-through"
                    : "text-lg font-bold text-tinta tabular-nums"
                }
              >
                {formatearPesos(pago.monto)} · {ETIQUETAS_MEDIO[pago.medio]}
              </p>
              <p className="text-sm text-secundario tabular-nums">
                {formatearFechaHora(pago.createdAt)}
              </p>
              {pago.anuladoAt ? (
                <p className="text-sm text-secundario tabular-nums">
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
