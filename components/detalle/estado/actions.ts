"use server";

import { revalidatePath } from "next/cache";
import { type Db, getDb } from "@/db/client";
import {
  ErrorDominio,
  mensajeDeError,
  type ResultadoAccion,
} from "@/lib/errors";
import { cancelar, entregar, marcarListo } from "@/lib/pedidos/estado";
import { requireLavaderoId } from "@/lib/session";

async function ejecutarCambioEstado(
  pedidoId: number,
  operacion: (db: Db, lavaderoId: number, pedidoId: number) => Promise<void>,
): Promise<ResultadoAccion> {
  const lavaderoId = await requireLavaderoId();

  if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }

  try {
    await operacion(getDb(), lavaderoId, pedidoId);
  } catch (err) {
    if (err instanceof ErrorDominio) {
      return { ok: false, codigo: err.codigo, mensaje: err.message };
    }
    throw err;
  }

  revalidatePath(`/pedidos/${pedidoId}`);
  revalidatePath(`/pedidos/${pedidoId}/pagos`);
  revalidatePath("/pedidos");
  revalidatePath("/caja");

  return { ok: true };
}

export async function marcarListoAction(
  pedidoId: number,
): Promise<ResultadoAccion> {
  return ejecutarCambioEstado(pedidoId, marcarListo);
}

export async function entregarAction(
  pedidoId: number,
): Promise<ResultadoAccion> {
  return ejecutarCambioEstado(pedidoId, entregar);
}

export async function cancelarAction(
  pedidoId: number,
): Promise<ResultadoAccion> {
  return ejecutarCambioEstado(pedidoId, cancelar);
}
