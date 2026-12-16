import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { clientes, lavaderos, pedidos } from "@/db/schema";
import { linkAviso } from "@/lib/aviso";
import { requireLavaderoId } from "@/lib/session";

export async function SeccionAviso({ pedidoId }: { pedidoId: number }) {
  const lavaderoId = await requireLavaderoId();
  const db = getDb();

  const [fila] = await db
    .select({
      numero: pedidos.numero,
      estado: pedidos.estado,
      clienteNombre: clientes.nombre,
      clienteTelefono: clientes.telefono,
      lavaderoNombre: lavaderos.nombre,
    })
    .from(pedidos)
    .innerJoin(
      clientes,
      and(
        eq(pedidos.clienteId, clientes.id),
        eq(clientes.lavaderoId, lavaderoId),
      ),
    )
    .innerJoin(lavaderos, eq(pedidos.lavaderoId, lavaderos.id))
    .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)));

  if (!fila || fila.estado !== "listo") {
    return null;
  }

  const href = linkAviso({
    telefono: fila.clienteTelefono,
    cliente: fila.clienteNombre,
    numero: fila.numero,
    lavadero: fila.lavaderoNombre,
  });

  return (
    <section
      aria-label="Aviso al cliente"
      className="space-y-2 border-t border-neutral-200 pt-4"
    >
      <h2 className="text-base font-semibold">Aviso al cliente</h2>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Avisar por WhatsApp
        </a>
      ) : (
        <p className="rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-700">
          No se le puede avisar: el cliente no dejó teléfono
        </p>
      )}
    </section>
  );
}
