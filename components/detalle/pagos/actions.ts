"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import { ErrorDominio, mensajeDeError, type ResultadoAccion } from "@/lib/errors";
import { parsearMonto } from "@/lib/monto";
import { anularPago, registrarPago } from "@/lib/pagos";
import { requireLavaderoId } from "@/lib/session";

export async function registrarPagoAction(
  pedidoId: number,
  datos: { monto: string; medio: Medio },
): Promise<ResultadoAccion> {
  const lavaderoId = await requireLavaderoId();
  const monto = parsearMonto(datos.monto);

  if (monto === null) {
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }

  try {
    await registrarPago(getDb(), lavaderoId, pedidoId, {
      monto,
      medio: datos.medio,
    });
  } catch (error) {
    if (error instanceof ErrorDominio) {
      return { ok: false, codigo: error.codigo, mensaje: error.message };
    }
    throw error;
  }

  revalidatePath(`/pedidos/${pedidoId}`);
  revalidatePath(`/pedidos/${pedidoId}/pagos`);
  revalidatePath("/pedidos");
  revalidatePath("/caja");
  return { ok: true };
}

export async function anularPagoAction(
  pedidoId: number,
  pagoId: number,
): Promise<ResultadoAccion> {
  const lavaderoId = await requireLavaderoId();

  try {
    await anularPago(getDb(), lavaderoId, pagoId);
  } catch (error) {
    if (error instanceof ErrorDominio) {
      return { ok: false, codigo: error.codigo, mensaje: error.message };
    }
    throw error;
  }

  revalidatePath(`/pedidos/${pedidoId}`);
  revalidatePath(`/pedidos/${pedidoId}/pagos`);
  revalidatePath("/pedidos");
  revalidatePath("/caja");
  return { ok: true };
}
