import { notFound } from "next/navigation";
import { BarraPedido } from "@/components/detalle/BarraPedido";
import {
  obtenerPagosDePedido,
  obtenerPedidoDetalle,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { SeccionPagos } from "@/components/detalle/pagos/SeccionPagos";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PagosPedidoPage({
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

  const [pedido, listaPagos] = await Promise.all([
    obtenerPedidoDetalle(lavaderoId, pedidoId),
    obtenerPagosDePedido(lavaderoId, pedidoId),
  ]);

  if (!pedido) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <BarraPedido
        volverHref={`/pedidos/${pedido.id}`}
        numero={pedido.numero}
      />

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Pagos
        </h1>
        <p className="text-base text-neutral-600">{pedido.clienteNombre}</p>
      </div>

      <SeccionPagos pedidoId={pedido.id} pagos={listaPagos} />
    </div>
  );
}
