"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import { ErrorDominio, mensajeDeError, type ResultadoAccion } from "@/lib/errors";
import { parsearMonto } from "@/lib/monto";
import { anularPago, registrarPago } from "@/lib/pagos";
import { requireLavaderoId } from "@/lib/session";

const MAX_INT4 = 2147483647;

function esIdValido(valor: unknown): boolean {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= MAX_INT4
  );
}

function sonDatosPagoValidos(valor: unknown): boolean {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }
  const { monto, medio } = valor as { monto?: unknown; medio?: unknown };
  return typeof monto === "string" && typeof medio === "string";
}

export async function registrarPagoAction(
  pedidoId: number,
  datos: { monto: string; medio: Medio },
): Promise<ResultadoAccion> {
  const lavaderoId = await requireLavaderoId();
  if (!esIdValido(pedidoId) || !sonDatosPagoValidos(datos)) {
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }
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
  if (!esIdValido(pedidoId) || !esIdValido(pagoId)) {
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }

  try {
    await anularPago(getDb(), lavaderoId, pagoId, { pedidoId });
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
