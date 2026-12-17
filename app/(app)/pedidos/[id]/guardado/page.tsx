import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonComprobante } from "@/components/detalle/comprobante/BotonComprobante";
import {
  obtenerPedidoDetalle,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { getDb } from "@/db/client";
import { linkComprobante } from "@/lib/comprobante";
import { saldoDePedido } from "@/lib/saldo";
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

  const pedido = await obtenerPedidoDetalle(lavaderoId, pedidoId);

  if (!pedido) {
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
        saldo: await saldoDePedido(getDb(), lavaderoId, pedido.id),
      })
    : null;

  return (
    <section className="flex min-h-[calc(100vh-2rem)] flex-col justify-between py-6">
      <div className="space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl">
          <span aria-hidden="true">✓</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          ¡Pedido guardado!
        </h1>

        <div className="rounded-3xl border border-sky-200 bg-sky-50 px-6 py-8">
          <p className="text-lg font-semibold text-sky-900">
            Escribí en la bolsa:
          </p>
          <p
            data-testid="numero-bolsa"
            className="mt-2 text-7xl font-extrabold tabular-nums tracking-tight text-sky-700"
          >
            {pedido.numero}
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {puedeMandarComprobante ? (
          <BotonComprobante href={comprobanteHref} numero={pedido.numero} />
        ) : null}
        <Link
          href={`/pedidos/${pedido.id}`}
          className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98]"
        >
          Ver el pedido
        </Link>
        <Link
          href="/pedidos"
          className="flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-neutral-300 bg-white px-5 py-3.5 text-lg font-semibold text-neutral-800 transition-colors duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98]"
        >
          Ir al inicio
        </Link>
      </div>
    </section>
  );
}
