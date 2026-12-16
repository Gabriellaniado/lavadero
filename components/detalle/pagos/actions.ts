"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import { ErrorDominio, type ResultadoAccion } from "@/lib/errors";
import { anularPago, registrarPago } from "@/lib/pagos";
import { requireLavaderoId } from "@/lib/session";

function parsearMonto(texto: string): number {
  const recortado = texto.trim();
  if (!/^\d+$/.test(recortado) && !/^\d{1,3}(\.\d{3})+$/.test(recortado)) {
    return Number.NaN;
  }
  return Number(recortado.replace(/\./g, ""));
}

export async function registrarPagoAction(
  pedidoId: number,
  datos: { monto: string; medio: Medio },
): Promise<ResultadoAccion> {
  const lavaderoId = await requireLavaderoId();
  const monto = parsearMonto(datos.monto);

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
  revalidatePath("/pedidos");
  revalidatePath("/caja");
  return { ok: true };
}
