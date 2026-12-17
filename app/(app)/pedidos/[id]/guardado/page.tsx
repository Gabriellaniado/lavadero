import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";
import {
  obtenerPedidoDetalle,
  obtenerSaldoDePedido,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { linkComprobante } from "@/lib/comprobante";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PedidoGuardadoPage({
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

  const [pedido, saldo] = await Promise.all([
    obtenerPedidoDetalle(lavaderoId, pedidoId),
    obtenerSaldoDePedido(lavaderoId, pedidoId),
  ]);

  if (!pedido || saldo === null) {
    notFound();
  }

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
    <section className="flex min-h-[calc(100vh-2rem)] flex-col justify-between py-6">
      <div className="space-y-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pagado/15 text-2xl font-bold text-pagado">
          <span aria-hidden="true">✓</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-tinta">
          ¡Pedido guardado!
        </h1>

        <div className="flex flex-col items-center gap-5 rounded-tarjeta bg-superficie px-6 py-8 shadow-tarjeta">
          <p className="text-base font-semibold text-secundario">
            Escribí en la bolsa:
          </p>
          <div data-testid="burbuja" className="burbuja-grande">
            <span className="mt-2 text-xs font-semibold tracking-[3px] text-tinta">
              BOLSA
            </span>
            <p
              data-testid="numero-bolsa"
              className="text-6xl leading-[1.05] font-extrabold tabular-nums tracking-tight text-numero"
            >
              {pedido.numero}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {puedeMandarComprobante ? (
          <BotonComprobante href={comprobanteHref} numero={pedido.numero} />
        ) : null}
        <Link
          href={`/pedidos/${pedido.id}`}
          className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-accion px-5 py-3.5 text-lg font-bold text-white shadow-suave transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98]"
        >
          Ver el pedido
        </Link>
        <Link
          href="/pedidos"
          className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-tinta/15 bg-superficie px-5 py-3.5 text-lg font-semibold text-tinta shadow-suave transition-colors duration-150 ease-out hover:bg-burbuja-claro active:scale-[0.98]"
        >
          Ir al inicio
        </Link>
      </div>
    </section>
  );
}
