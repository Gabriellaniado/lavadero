import Link from "next/link";
import type { Estado } from "@/db/schema";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";
import { haceCuanto } from "@/lib/fechas";
import type { PedidoResumen } from "@/lib/pedidos/buscar";

const ESTILO_ESTADO: Record<
  Estado,
  { badge: string; borde: string; avatar: string }
> = {
  recibido: {
    badge: "bg-amber-100 text-amber-800",
    borde: "border-l-amber-500",
    avatar: "bg-amber-100 text-amber-800",
  },
  listo: {
    badge: "bg-emerald-100 text-emerald-800",
    borde: "border-l-emerald-500",
    avatar: "bg-emerald-100 text-emerald-800",
  },
  entregado: {
    badge: "bg-slate-100 text-slate-700",
    borde: "border-l-slate-400",
    avatar: "bg-slate-100 text-slate-700",
  },
  cancelado: {
    badge: "bg-rose-100 text-rose-800",
    borde: "border-l-rose-500",
    avatar: "bg-rose-100 text-rose-800",
  },
};

function formatearPesos(monto: number): string {
  return `$${new Intl.NumberFormat("es-AR").format(monto)}`;
}

function inicialDeCliente(nombre: string): string {
  return nombre.trim().charAt(0).toLocaleUpperCase("es-AR") || "?";
}

type Props = {
  pedidos: PedidoResumen[];
  hayFiltro: boolean;
  verMasHref?: string;
};

export function ListaPedidos({ pedidos, hayFiltro, verMasHref }: Props) {
  if (pedidos.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-xs">
        <p className="text-base font-medium text-slate-700">
          {hayFiltro
            ? "No encontramos pedidos con ese filtro."
            : "No hay pedidos pendientes."}
        </p>
        {!hayFiltro ? (
          <p className="mt-2 text-sm text-slate-500">
            Tocá <span className="font-semibold text-slate-700">Nuevo</span>{" "}
            abajo para cargar uno.
          </p>
        ) : null}
      </div>
    );
  }

  const ahora = new Date();

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
      {pedidos.map((pedido) => {
        const estilo = ESTILO_ESTADO[pedido.estado];

        return (
          <li key={pedido.id}>
            <Link
              href={`/pedidos/${pedido.id}`}
              className={`block rounded-2xl border border-slate-200/80 border-l-4 bg-white p-4 shadow-sm transition-all duration-150 ease-out hover:shadow-md active:scale-[0.99] ${estilo.borde}`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold ${estilo.avatar}`}
                >
                  {inicialDeCliente(pedido.cliente)}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold tracking-tight tabular-nums text-slate-900">
                      #{pedido.numero}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${estilo.badge}`}
                    >
                      {ETIQUETA_ESTADO[pedido.estado]}
                    </span>
                    <span className="text-xs text-slate-500">
                      {haceCuanto(pedido.createdAt, ahora)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-base font-semibold text-slate-900">
                    {pedido.cliente}
                  </p>
                  {pedido.telefono ? (
                    <p className="mt-0.5 text-sm tabular-nums text-slate-500">
                      {pedido.telefono}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col items-end text-right">
                  <p className="text-base font-bold tabular-nums text-slate-900">
                    {formatearPesos(pedido.total)}
                  </p>
                  {pedido.estado === "cancelado" ? null : pedido.saldo > 0 ? (
                    <span className="mt-1.5 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-amber-800">
                      Falta {formatearPesos(pedido.saldo)}
                    </span>
                  ) : (
                    <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Pago
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
      </ul>
      {verMasHref ? (
        <Link
          href={verMasHref}
          scroll={false}
          className="flex min-h-12 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base font-semibold text-sky-700 shadow-xs transition-colors duration-150 ease-out hover:bg-slate-50 active:scale-[0.98]"
        >
          Ver más
        </Link>
      ) : null}
    </div>
  );
}
