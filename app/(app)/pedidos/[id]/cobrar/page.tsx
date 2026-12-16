import { notFound, redirect } from "next/navigation";
import { BarraPedido } from "@/components/detalle/BarraPedido";
import {
  obtenerPedidoDetalle,
  parsearPedidoId,
} from "@/components/detalle/datos";
import { formatearPesos } from "@/components/detalle/formato";
import { FormularioPago } from "@/components/detalle/pagos/FormularioPago";
import { getDb } from "@/db/client";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CobrarPedidoPage({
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

  const saldo = await saldoDePedido(getDb(), lavaderoId, pedido.id);

  if (pedido.estado === "cancelado" || saldo <= 0) {
    redirect(`/pedidos/${pedido.id}`);
  }

  return (
    <div className="space-y-5">
      <BarraPedido
        volverHref={`/pedidos/${pedido.id}`}
        numero={pedido.numero}
      />

      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          {pedido.clienteNombre}
        </h1>

        <div className="flex items-baseline justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3.5">
          <span className="text-base font-medium text-neutral-600">
            Falta cobrar
          </span>
          <span className="text-2xl font-bold tracking-tight text-neutral-900 tabular-nums">
            {formatearPesos(saldo)}
          </span>
        </div>
      </div>

      <FormularioPago pedidoId={pedido.id} saldo={saldo} />
    </div>
  );
}
