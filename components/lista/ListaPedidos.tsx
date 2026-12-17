import Link from "next/link";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";
import { haceCuanto } from "@/lib/fechas";
import type { PedidoResumen } from "@/lib/pedidos/buscar";

function formatearPesos(monto: number): string {
  return `$${new Intl.NumberFormat("es-AR").format(monto)}`;
}

type Props = {
  pedidos: PedidoResumen[];
  hayFiltro: boolean;
  verMasHref?: string;
};

export function ListaPedidos({ pedidos, hayFiltro, verMasHref }: Props) {
  if (pedidos.length === 0) {
    return (
      <div className="rounded-tarjeta border border-dashed border-tinta/20 bg-superficie px-5 py-10 text-center shadow-suave">
        <p className="text-base font-semibold text-tinta">
          {hayFiltro
            ? "No encontramos pedidos con ese filtro."
            : "No hay pedidos pendientes."}
        </p>
        {!hayFiltro ? (
          <p className="mt-2 text-sm text-secundario">
            Tocá <span className="font-bold text-tinta">Nuevo</span> abajo para
            cargar uno.
          </p>
        ) : null}
      </div>
    );
  }

  const ahora = new Date();

  return (
    <div className="space-y-3.5">
      <ul className="space-y-3.5">
        {pedidos.map((pedido) => (
          <li key={pedido.id}>
            <Link
              href={`/pedidos/${pedido.id}`}
              className="flex min-h-[116px] items-center gap-3.5 rounded-tarjeta bg-superficie p-3.5 shadow-tarjeta transition-transform duration-150 ease-out active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accion"
            >
              <span data-testid="burbuja" className="burbuja shrink-0">
                <span className="mt-1.5 text-[9px] font-medium tracking-[2px] text-tinta">
                  BOLSA
                </span>
                <strong className="text-[34px] leading-[1.05] font-bold tabular-nums text-numero">
                  {pedido.numero}
                </strong>
              </span>

              <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch pt-1">
                <div>
                  <p className="truncate text-[15px] font-bold text-tinta">
                    {pedido.cliente}
                  </p>
                  <p className="mt-1 text-xs text-secundario">
                    {ETIQUETA_ESTADO[pedido.estado]} ·{" "}
                    {haceCuanto(pedido.createdAt, ahora)}
                  </p>
                  {pedido.telefono ? (
                    <p className="mt-0.5 truncate text-xs tabular-nums text-secundario">
                      {pedido.telefono}
                    </p>
                  ) : null}
                </div>

                <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                  <p className="text-[19px] leading-tight font-bold tabular-nums text-tinta">
                    {formatearPesos(pedido.total)}
                  </p>

                  {pedido.estado === "cancelado" ? null : pedido.saldo > 0 ? (
                    <span className="sello shrink-0 tabular-nums text-deuda">
                      Falta {formatearPesos(pedido.saldo)}
                    </span>
                  ) : (
                    <span className="sello shrink-0 text-pagado">Pagado</span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {verMasHref ? (
        <Link
          href={verMasHref}
          scroll={false}
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-superficie px-5 py-3 text-base font-bold text-accion shadow-suave transition-colors duration-150 ease-out hover:bg-burbuja-claro active:scale-[0.98]"
        >
          Ver más
        </Link>
      ) : null}
    </div>
  );
}
