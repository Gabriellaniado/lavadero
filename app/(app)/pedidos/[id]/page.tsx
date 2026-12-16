import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { SeccionAviso } from "@/components/detalle/aviso/SeccionAviso";
import { SeccionEstado } from "@/components/detalle/estado/SeccionEstado";
import { SeccionPagos } from "@/components/detalle/pagos/SeccionPagos";
import { getDb } from "@/db/client";
import { clientes, pedidos } from "@/db/schema";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

const MAX_INT4 = 2147483647;

function formatearPesos(monto: number): string {
  return `$${new Intl.NumberFormat("es-AR").format(monto)}`;
}

export default async function DetallePedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const lavaderoId = await requireLavaderoId();
  const { id } = await params;
  const pedidoId = Number(id);

  if (!Number.isInteger(pedidoId) || pedidoId <= 0 || pedidoId > MAX_INT4) {
    notFound();
  }

  const db = getDb();
  const [fila] = await db
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      total: pedidos.total,
      estado: pedidos.estado,
      createdAt: pedidos.createdAt,
      clienteNombre: clientes.nombre,
      clienteTelefono: clientes.telefono,
    })
    .from(pedidos)
    .innerJoin(clientes, eq(pedidos.clienteId, clientes.id))
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  if (!fila) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1 border-b border-neutral-200 pb-4">
        <h1 className="text-xl font-semibold">Pedido #{fila.numero}</h1>
        <p className="text-sm text-neutral-700">{fila.clienteNombre}</p>
        {fila.clienteTelefono ? (
          <p className="text-xs text-neutral-500">{fila.clienteTelefono}</p>
        ) : null}
        <p className="text-sm font-medium">Total: {formatearPesos(fila.total)}</p>
      </header>

      <SeccionEstado pedidoId={fila.id} />
      <SeccionPagos pedidoId={fila.id} />
      <SeccionAviso pedidoId={fila.id} />
    </div>
  );
}
