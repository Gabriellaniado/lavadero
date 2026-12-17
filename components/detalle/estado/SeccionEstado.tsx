import { getDb } from "@/db/client";
import { linkAviso } from "@/lib/aviso";
import { saldoDePedido } from "@/lib/saldo";
import { requireLavaderoId } from "@/lib/session";
import {
  obtenerPedidoDetalle,
  obtenerTienePagosVigentes,
} from "../datos";
import { ControlesEstado } from "./ControlesEstado";

export async function SeccionEstado({ pedidoId }: { pedidoId: number }) {
  const lavaderoId = await requireLavaderoId();
  const pedido = await obtenerPedidoDetalle(lavaderoId, pedidoId);

  if (!pedido) {
    return null;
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

  return (
    <ControlesEstado
      pedidoId={pedido.id}
      estado={pedido.estado}
      saldo={saldo}
      tienePagosVigentes={tienePagosVigentes}
      avisoHref={avisoHref}
      cliente={pedido.clienteNombre}
    />
  );
}
