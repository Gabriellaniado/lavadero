import { notFound } from "next/navigation";
import { BarraPedido } from "@/components/detalle/BarraPedido";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";
import {
  obtenerPedidoDetalle,
  obtenerSaldoDePedido,
  obtenerTienePagosVigentes,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { ControlesEstado } from "@/components/detalle/estado/ControlesEstado";
import { ETIQUETAS_MEDIO, formatearPesos } from "@/components/detalle/formato";
import { PasosPedido } from "@/components/detalle/PasosPedido";
import type { Medio } from "@/db/schema";
import { linkAviso } from "@/lib/aviso";
import { linkComprobante } from "@/lib/comprobante";
import { haceCuanto } from "@/lib/fechas";
import { esMedioValido } from "@/lib/medios";
import { parsearMonto } from "@/lib/monto";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

type DetalleSearchParams = {
  cobrado?: string | string[];
  medio?: string | string[];
};

function parsearAvisoCobro(
  query: DetalleSearchParams,
): { monto: number; medio: Medio } | null {
  const cobradoRaw = typeof query.cobrado === "string" ? query.cobrado : "";
  const medioRaw = typeof query.medio === "string" ? query.medio : "";
  if (!/^\d+$/.test(cobradoRaw)) return null;
  const monto = parsearMonto(cobradoRaw);
  if (monto === null || !esMedioValido(medioRaw)) return null;
  return { monto, medio: medioRaw };
}

export default async function DetallePedidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<DetalleSearchParams>;
}) {
  const lavaderoId = await requireLavaderoId();
  const { id } = await params;
  const pedidoId = parsearPedidoId(id);

  if (pedidoId === null) {
    notFound();
  }

  const [pedido, saldo, tienePagosVigentes, query] = await Promise.all([
    obtenerPedidoDetalle(lavaderoId, pedidoId),
    obtenerSaldoDePedido(lavaderoId, pedidoId),
    obtenerTienePagosVigentes(lavaderoId, pedidoId),
    searchParams ?? Promise.resolve<DetalleSearchParams>({}),
  ]);

  if (!pedido || saldo === null) {
    notFound();
  }

  const avisoCobro = parsearAvisoCobro(query);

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

      {avisoCobro ? (
        <p
          role="status"
          className="rounded-tarjeta border border-pagado/25 bg-pagado/10 px-4 py-3 text-base font-semibold text-pagado"
        >
          Cobraste {formatearPesos(avisoCobro.monto)} en{" "}
          {ETIQUETAS_MEDIO[avisoCobro.medio]}
        </p>
      ) : null}

      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-tinta">
            {pedido.clienteNombre}
          </h1>
          <p className="text-sm text-tinta/75">
            Entró {haceCuanto(pedido.createdAt, new Date())}
          </p>
        </div>

        <PasosPedido estado={pedido.estado} />

        {pedido.estado !== "cancelado" ? (
          saldo > 0 ? (
            <section
              aria-label="Saldo del pedido"
              className="rounded-tarjeta bg-superficie px-5 py-5 text-center shadow-tarjeta"
            >
              <p className="text-sm font-semibold text-secundario">
                Falta cobrar
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight text-deuda tabular-nums">
                {formatearPesos(saldo)}
              </p>
              {saldo < pedido.total ? (
                <p className="mt-1.5 text-sm text-secundario tabular-nums">
                  Total {formatearPesos(pedido.total)}
                </p>
              ) : null}
            </section>
          ) : (
            <section
              aria-label="Saldo del pedido"
              className="flex items-center justify-center gap-2.5 rounded-tarjeta border border-pagado/25 bg-superficie px-5 py-4 text-pagado shadow-tarjeta"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pagado text-white"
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
        cliente={pedido.clienteNombre}
      />

      {puedeMandarComprobante ? (
        <BotonComprobante
          href={comprobanteHref}
          numero={pedido.numero}
          variante={pedido.estado === "listo" ? "link" : "boton"}
        />
      ) : null}
    </div>
  );
}
