import { and, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { type Medio, medioEnum, pagos, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { saldoDePedido } from "@/lib/saldo";

const MEDIOS_VALIDOS: ReadonlySet<string> = new Set(medioEnum.enumValues);

export async function registrarPago(
  db: Db,
  lavaderoId: number,
  pedidoId: number,
  datos: { monto: number; medio: Medio },
): Promise<{ id: number }> {
  return db.transaction(async (tx) => {
    const [pedido] = await tx
      .select({ id: pedidos.id, estado: pedidos.estado })
      .from(pedidos)
      .where(and(eq(pedidos.id, pedidoId), eq(pedidos.lavaderoId, lavaderoId)))
      .for("update");

    if (!pedido) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    if (
      !Number.isInteger(datos.monto) ||
      datos.monto <= 0 ||
      !MEDIOS_VALIDOS.has(datos.medio)
    ) {
      throw new ErrorDominio("DATOS_INVALIDOS");
    }

    if (pedido.estado === "cancelado") {
      throw new ErrorDominio("PEDIDO_CANCELADO");
    }

    const saldo = await saldoDePedido(tx, lavaderoId, pedidoId);
    if (datos.monto > saldo) {
      throw new ErrorDominio("SUPERA_SALDO");
    }

    const [creado] = await tx
      .insert(pagos)
      .values({
        lavaderoId,
        pedidoId,
        monto: datos.monto,
        medio: datos.medio,
      })
      .returning({ id: pagos.id });

    return { id: creado.id };
  });
}

export async function anularPago(
  db: Db,
  lavaderoId: number,
  pagoId: number,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [pagoInicial] = await tx
      .select({ id: pagos.id, pedidoId: pagos.pedidoId })
      .from(pagos)
      .where(and(eq(pagos.id, pagoId), eq(pagos.lavaderoId, lavaderoId)));

    if (!pagoInicial) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    const [pedido] = await tx
      .select({ id: pedidos.id })
      .from(pedidos)
      .where(
        and(
          eq(pedidos.id, pagoInicial.pedidoId),
          eq(pedidos.lavaderoId, lavaderoId),
        ),
      )
      .for("update");

    if (!pedido) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    const [pago] = await tx
      .select({ id: pagos.id, anuladoAt: pagos.anuladoAt })
      .from(pagos)
      .where(and(eq(pagos.id, pagoId), eq(pagos.lavaderoId, lavaderoId)));

    if (!pago) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    if (pago.anuladoAt !== null) {
      throw new ErrorDominio("YA_ANULADO");
    }

    await tx
      .update(pagos)
      .set({ anuladoAt: new Date() })
      .where(and(eq(pagos.id, pagoId), eq(pagos.lavaderoId, lavaderoId)));
  });
}
