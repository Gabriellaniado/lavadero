import Link from "next/link";
import type { Estado } from "@/db/schema";
import type { PedidoResumen } from "@/lib/pedidos/buscar";

const ETIQUETA_ESTADO: Record<Estado, string> = {
  recibido: "Llegó",
  listo: "Lista",
  entregado: "Se fue",
  cancelado: "Cancelado",
};

const ESTILO_ESTADO: Record<Estado, string> = {
  recibido: "bg-sky-100 text-sky-800",
  listo: "bg-emerald-100 text-emerald-800",
  entregado: "bg-neutral-100 text-neutral-700",
  cancelado: "bg-rose-100 text-rose-800",
};

function formatearPesos(monto: number): string {
  return `$${new Intl.NumberFormat("es-AR").format(monto)}`;
}

type Props = {
  pedidos: PedidoResumen[];
  hayFiltro: boolean;
};

export function ListaPedidos({ pedidos, hayFiltro }: Props) {
  if (pedidos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-10 text-center">
        <p className="text-base font-medium text-neutral-700">
          {hayFiltro
            ? "No encontramos pedidos con ese filtro."
            : "Todavía no hay pedidos."}
        </p>
        {!hayFiltro ? (
          <p className="mt-2 text-sm text-neutral-500">
            Tocá <span className="font-semibold text-neutral-700">Nuevo</span> abajo para cargar el primero.
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      {pedidos.map((pedido) => (
        <li key={pedido.id}>
          <Link
            href={`/pedidos/${pedido.id}`}
            className="block px-4 py-4 transition-colors duration-150 ease-out hover:bg-neutral-50 active:bg-neutral-100"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tabular-nums text-neutral-900">
                    #{pedido.numero}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${ESTILO_ESTADO[pedido.estado]}`}
                  >
                    {ETIQUETA_ESTADO[pedido.estado]}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-base font-semibold text-neutral-900">
                  {pedido.cliente}
                </p>
                {pedido.telefono ? (
                  <p className="mt-0.5 text-sm tabular-nums text-neutral-500">
                    {pedido.telefono}
                  </p>
                ) : null}
              </div>

              <div className="shrink-0 text-right">
                <p className="text-base font-bold tabular-nums text-neutral-900">
                  {formatearPesos(pedido.total)}
                </p>
                {pedido.estado === "cancelado" ? null : pedido.saldo > 0 ? (
                  <p className="mt-1 text-sm font-semibold tabular-nums text-amber-700">
                    Falta {formatearPesos(pedido.saldo)}
                  </p>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-emerald-700">
                    Pago
                  </p>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
