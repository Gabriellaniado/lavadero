import { and, eq, gte, isNull, lt, ne, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { type Medio, pagos, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";

export type Caja = {
  porMedio: Record<Medio, number>;
  cobrado: number;
  porCobrar: number;
};

const FECHA_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function intervaloDiaArgentina(fecha: string): { desde: Date; hasta: Date } {
  const match = FECHA_RE.exec(fecha);
  if (!match) {
    throw new ErrorDominio("DATOS_INVALIDOS");
  }

  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  const verificacion = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    verificacion.getUTCFullYear() !== anio ||
    verificacion.getUTCMonth() !== mes - 1 ||
    verificacion.getUTCDate() !== dia
  ) {
    throw new ErrorDominio("DATOS_INVALIDOS");
  }

  // Argentina es UTC-03:00 fijo (sin horario de verano):
  // 00:00:00-03:00 equivale a 03:00:00Z del mismo día calendario.
  const desde = new Date(Date.UTC(anio, mes - 1, dia, 3, 0, 0, 0));
  const hasta = new Date(Date.UTC(anio, mes - 1, dia + 1, 3, 0, 0, 0));

  return { desde, hasta };
}

export async function cajaDelDia(
  db: Db,
  lavaderoId: number,
  fecha: string,
): Promise<Caja> {
  const { desde, hasta } = intervaloDiaArgentina(fecha);

  const [filasPagos, [totalesPedidos], [totalesPagados]] = await Promise.all([
    db
      .select({
        medio: pagos.medio,
        total: sql<number>`coalesce(sum(${pagos.monto}), 0)::int`,
      })
      .from(pagos)
      .where(
        and(
          eq(pagos.lavaderoId, lavaderoId),
          isNull(pagos.anuladoAt),
          gte(pagos.createdAt, desde),
          lt(pagos.createdAt, hasta),
        ),
      )
      .groupBy(pagos.medio),

    db
      .select({
        total: sql<number>`coalesce(sum(${pedidos.total}), 0)::int`,
      })
      .from(pedidos)
      .where(
        and(eq(pedidos.lavaderoId, lavaderoId), ne(pedidos.estado, "cancelado")),
      ),

    db
      .select({
        pagado: sql<number>`coalesce(sum(${pagos.monto}), 0)::int`,
      })
      .from(pagos)
      .innerJoin(pedidos, eq(pagos.pedidoId, pedidos.id))
      .where(
        and(
          eq(pagos.lavaderoId, lavaderoId),
          eq(pedidos.lavaderoId, lavaderoId),
          ne(pedidos.estado, "cancelado"),
          isNull(pagos.anuladoAt),
        ),
      ),
  ]);

  const porMedio: Record<Medio, number> = {
    efectivo: 0,
    transferencia: 0,
    mercado_pago: 0,
    tarjeta: 0,
  };

  for (const fila of filasPagos) {
    porMedio[fila.medio] = Number(fila.total);
  }

  const cobrado =
    porMedio.efectivo +
    porMedio.transferencia +
    porMedio.mercado_pago +
    porMedio.tarjeta;

  const porCobrar =
    Number(totalesPedidos?.total ?? 0) - Number(totalesPagados?.pagado ?? 0);

  return {
    porMedio,
    cobrado,
    porCobrar,
  };
}
