import { notFound } from "next/navigation";
import { BarraPedido } from "@/components/detalle/BarraPedido";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";
import {
  obtenerPedidoDetalle,
  obtenerTienePagosVigentes,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { ControlesEstado } from "@/components/detalle/estado/ControlesEstado";
import { formatearPesos } from "@/components/detalle/formato";
import { PasosPedido } from "@/components/detalle/PasosPedido";
import { getDb } from "@/db/client";
import { linkAviso } from "@/lib/aviso";
import { linkComprobante } from "@/lib/comprobante";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DetallePedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const lavaderoId = await requireLavaderoId();
  const { id } = await params;
  const pedidoId = parsearPedidoId(id);

  if (pedidoId === null) {
    notFound();
  }

  const pedido = await obtenerPedidoDetalle(lavaderoId, pedidoId);

  if (!pedido) {
    notFound();
  }

  const db = getDb();
  const [saldo, tienePagosVigentes] = await Promise.all([
    saldoDePedido(db, lavaderoId, pedido.id),
    obtenerTienePagosVigentes(lavaderoId, pedido.id),
  ]);

  const avisoHref =
    pedido.estado === "listo"
      ? linkAviso({
          telefono: pedido.clienteTelefono,
          cliente: pedido.clienteNombre,
          numero: pedido.numero,
          lavadero: pedido.lavaderoNombre,
        })
      : null;

  const puedeMandarComprobante =
    pedido.estado === "recibido" || pedido.estado === "listo";
  const comprobanteHref = puedeMandarComprobante
    ? linkComprobante({
        telefono: pedido.clienteTelefono,
        cliente: pedido.clienteNombre,
        numero: pedido.numero,
        lavadero: pedido.lavaderoNombre,
        total: pedido.total,
        saldo,
      })
    : null;

  return (
    <div className="space-y-5">
      <BarraPedido volverHref="/pedidos" numero={pedido.numero} />

      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          {pedido.clienteNombre}
        </h1>

        <PasosPedido estado={pedido.estado} />

        {pedido.estado !== "cancelado" ? (
          saldo > 0 ? (
            <section
              aria-label="Saldo del pedido"
              className="rounded-2xl border border-neutral-200 bg-neutral-50 px-5 py-4 text-center"
            >
              <p className="text-base font-medium text-neutral-600">
                Falta cobrar
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight text-neutral-900 tabular-nums">
                {formatearPesos(saldo)}
              </p>
              {saldo < pedido.total ? (
                <p className="mt-1.5 text-sm text-neutral-500 tabular-nums">
                  Total {formatearPesos(pedido.total)}
                </p>
              ) : null}
            </section>
          ) : (
            <section
              aria-label="Saldo del pedido"
              className="flex items-center justify-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
                </svg>
              </span>
              <p className="text-xl font-bold tracking-tight">Está pago</p>
            </section>
          )
        ) : null}
      </div>

      <ControlesEstado
        pedidoId={pedido.id}
        estado={pedido.estado}
        saldo={saldo}
        tienePagosVigentes={tienePagosVigentes}
        avisoHref={avisoHref}
      />

      {puedeMandarComprobante ? (
        <BotonComprobante href={comprobanteHref} numero={pedido.numero} />
      ) : null}
    </div>
  );
}
