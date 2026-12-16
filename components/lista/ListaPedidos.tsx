import Link from "next/link";
import type { Estado } from "@/db/schema";
import type { PedidoResumen } from "@/lib/pedidos/buscar";

const ETIQUETA_ESTADO: Record<Estado, string> = {
  recibido: "Recibido",
  listo: "Listo",
  entregado: "Entregado",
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
      <div className="rounded-lg border border-dashed border-neutral-300 px-4 py-8 text-center">
        <p className="text-sm text-neutral-600">
          {hayFiltro
            ? "No encontramos pedidos con ese filtro."
            : "Todavía no hay pedidos cargados."}
        </p>
        {!hayFiltro ? (
          <Link
            href="/pedidos/nuevo"
            className="mt-3 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Cargar primer pedido
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <ul className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
      {pedidos.map((pedido) => (
        <li key={pedido.id}>
          <Link
            href={`/pedidos/${pedido.id}`}
            className="block px-3.5 py-3 transition-colors hover:bg-neutral-50 active:bg-neutral-100"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-neutral-900">
                    #{pedido.numero}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[pedido.estado]}`}
                  >
                    {ETIQUETA_ESTADO[pedido.estado]}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-medium text-neutral-800">
                  {pedido.cliente}
                </p>
                {pedido.telefono ? (
                  <p className="text-xs text-neutral-500">{pedido.telefono}</p>
                ) : null}
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-neutral-900">
                  {formatearPesos(pedido.total)}
                </p>
                {pedido.estado === "cancelado" ? null : pedido.saldo > 0 ? (
                  <p className="mt-0.5 text-xs font-medium text-amber-700">
                    Saldo {formatearPesos(pedido.saldo)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs font-medium text-emerald-700">
                    Pagado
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
