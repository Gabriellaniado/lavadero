import {
  and,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  like,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { Db } from "@/db/client";
import { clientes, pagos, pedidos, type Estado } from "@/db/schema";
import { normalizarTelefono } from "@/lib/telefono";

export type PedidoResumen = {
  id: number;
  numero: number;
  cliente: string;
  telefono: string | null;
  estado: Estado;
  total: number;
  saldo: number;
  createdAt: Date;
};

const MAX_INT4 = 2147483647;

function escaparLike(valor: string): string {
  return valor.replace(/[\\%_]/g, "\\$&");
}

export async function listarPedidos(
  db: Db,
  lavaderoId: number,
  filtro?: { estado?: Estado; texto?: string; limite?: number },
): Promise<PedidoResumen[]> {
  const condiciones: SQL[] = [eq(pedidos.lavaderoId, lavaderoId)];
  const texto = filtro?.texto?.trim();

  if (filtro?.estado) {
    condiciones.push(eq(pedidos.estado, filtro.estado));
  } else if (!texto) {
    condiciones.push(inArray(pedidos.estado, ["recibido", "listo"]));
  }

  let numeroBuscado: number | null = null;

  if (texto) {
    const condicionesTexto: SQL[] = [
      ilike(clientes.nombre, `%${escaparLike(texto)}%`),
    ];

    const matchNumero = /^#?(\d+)$/.exec(texto);
    if (matchNumero) {
      const numero = Number(matchNumero[1]);
      if (Number.isSafeInteger(numero) && numero >= 0 && numero <= MAX_INT4) {
        numeroBuscado = numero;
        condicionesTexto.push(eq(pedidos.numero, numero));
      }
    }

    const digitos = texto.replace(/\D/g, "");
    if (digitos.length >= 4 && /^[\d\s\-+().#]+$/.test(texto)) {
      condicionesTexto.push(like(clientes.telefono, `%${digitos}%`));
    }

    const telefonoNormalizado = normalizarTelefono(texto);
    if (telefonoNormalizado !== null) {
      condicionesTexto.push(eq(clientes.telefono, telefonoNormalizado));
    }

    const filtroTexto = or(...condicionesTexto);
    if (filtroTexto) {
      condiciones.push(filtroTexto);
    }
  }

  const consulta = db
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      cliente: clientes.nombre,
      telefono: clientes.telefono,
      estado: pedidos.estado,
      total: pedidos.total,
      pagado: sql<number>`coalesce(sum(${pagos.monto}), 0)::int`,
      createdAt: pedidos.createdAt,
    })
    .from(pedidos)
    .innerJoin(
      clientes,
      and(
        eq(pedidos.clienteId, clientes.id),
        eq(clientes.lavaderoId, lavaderoId),
      ),
    )
    .leftJoin(
      pagos,
      and(
        eq(pagos.pedidoId, pedidos.id),
        eq(pagos.lavaderoId, lavaderoId),
        isNull(pagos.anuladoAt),
      ),
    )
    .where(and(...condiciones))
    .groupBy(
      pedidos.id,
      pedidos.numero,
      pedidos.estado,
      pedidos.total,
      pedidos.createdAt,
      clientes.id,
      clientes.nombre,
      clientes.telefono,
    )
    .orderBy(
      ...(numeroBuscado !== null
        ? [
            sql`case when ${pedidos.numero} = ${numeroBuscado} then 0 else 1 end`,
            desc(pedidos.numero),
          ]
        : [desc(pedidos.numero)]),
    );

  const filas =
    filtro?.limite !== undefined
      ? await consulta.limit(filtro.limite)
      : await consulta;

  return filas.map((fila) => ({
    id: fila.id,
    numero: fila.numero,
    cliente: fila.cliente,
    telefono: fila.telefono,
    estado: fila.estado,
    total: fila.total,
    saldo: fila.total - Number(fila.pagado ?? 0),
    createdAt: fila.createdAt,
  }));
}

export async function contarPedidosPorEstado(
  db: Db,
  lavaderoId: number,
): Promise<Record<Estado, number>> {
  const filas = await db
    .select({
      estado: pedidos.estado,
      cantidad: sql<number>`count(*)::int`,
    })
    .from(pedidos)
    .where(eq(pedidos.lavaderoId, lavaderoId))
    .groupBy(pedidos.estado);

  const conteos: Record<Estado, number> = {
    recibido: 0,
    listo: 0,
    entregado: 0,
    cancelado: 0,
  };

  for (const fila of filas) {
    conteos[fila.estado] = Number(fila.cantidad);
  }

  return conteos;
}
