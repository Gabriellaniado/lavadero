import { linkAviso } from "@/lib/aviso";
import { requireLavaderoId } from "@/lib/session";
import { obtenerPedidoDetalle } from "../datos";

export async function SeccionAviso({ pedidoId }: { pedidoId: number }) {
  const lavaderoId = await requireLavaderoId();
  const fila = await obtenerPedidoDetalle(lavaderoId, pedidoId);

  if (!fila || fila.estado !== "listo") {
    return null;
  }

  const href = linkAviso({
    telefono: fila.clienteTelefono,
    cliente: fila.clienteNombre,
    numero: fila.numero,
    lavadero: fila.lavaderoNombre,
  });

  if (!href) {
    return (
      <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
        No se le puede avisar: el cliente no dejó teléfono
      </p>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-base font-semibold text-emerald-900 transition-[transform,background-color] duration-150 ease-out hover:bg-emerald-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
    >
      Avisarle que está lista
    </a>
  );
}
