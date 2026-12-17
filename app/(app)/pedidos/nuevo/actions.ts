"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import {
  ErrorDominio,
  mensajeDeError,
  type ResultadoAccion,
} from "@/lib/errors";
import { esMedioValido } from "@/lib/medios";
import { parsearMonto } from "@/lib/monto";
import { crearPedido } from "@/lib/pedidos/crear";
import { requireLavaderoId } from "@/lib/session";

export type EstadoCrearPedido = ResultadoAccion;

function datosInvalidos(mensaje?: string): EstadoCrearPedido {
  return {
    ok: false,
    codigo: "DATOS_INVALIDOS",
    mensaje: mensaje ?? mensajeDeError("DATOS_INVALIDOS"),
  };
}

export async function crearPedidoAction(
  _prevState: EstadoCrearPedido | null,
  formData: FormData,
): Promise<EstadoCrearPedido> {
  const lavaderoId = await requireLavaderoId();

  const nombre = String(formData.get("nombre") ?? "");
  const telefono = String(formData.get("telefono") ?? "");
  const totalRaw = String(formData.get("total") ?? "");
  const total = parsearMonto(totalRaw);
  if (nombre.trim().length === 0 || total === null) {
    return datosInvalidos();
  }

  const seniaRaw = String(formData.get("senia") ?? "").trim();
  let senia: { monto: number; medio: Medio } | undefined;
  if (seniaRaw !== "") {
    const monto = parsearMonto(seniaRaw);
    if (monto === null) {
      return datosInvalidos();
    }
    const medioRaw = String(formData.get("medio") ?? "").trim();
    if (medioRaw === "") {
      return datosInvalidos("Elegí cómo pagó la seña.");
    }
    if (!esMedioValido(medioRaw)) {
      return datosInvalidos();
    }
    senia = { monto, medio: medioRaw };
  }

  let creadoId: number;
  try {
    const creado = await crearPedido(getDb(), lavaderoId, {
      nombre,
      telefono,
      total,
      ...(senia ? { senia } : {}),
    });
    creadoId = creado.id;
  } catch (err) {
    if (err instanceof ErrorDominio) {
      return { ok: false, codigo: err.codigo, mensaje: err.message };
    }
    throw err;
  }

  revalidatePath("/pedidos");
  revalidatePath("/caja");
  redirect(`/pedidos/${creadoId}/guardado`);
}
