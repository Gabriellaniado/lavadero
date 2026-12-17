"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import {
  ErrorDominio,
  mensajeDeError,
  type ResultadoAccion,
} from "@/lib/errors";
import { parsearMonto } from "@/lib/monto";
import { crearPedido } from "@/lib/pedidos/crear";
import { requireLavaderoId } from "@/lib/session";

export type EstadoCrearPedido = ResultadoAccion;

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
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }

  let creadoId: number;
  try {
    const creado = await crearPedido(getDb(), lavaderoId, {
      nombre,
      telefono,
      total,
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
