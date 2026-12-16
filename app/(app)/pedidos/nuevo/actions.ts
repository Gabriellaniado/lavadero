"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { ErrorDominio, mensajeDeError, type ResultadoAccion } from "@/lib/errors";
import { parsearMonto } from "@/lib/monto";
import { buscarClientePorTelefono, crearPedido } from "@/lib/pedidos/crear";
import { requireLavaderoId } from "@/lib/session";

export type EstadoCrearPedido =
  | ResultadoAccion
  | {
      ok: false;
      conflictoTelefono: {
        clienteId: number;
        clienteNombre: string;
      };
    };

function normalizarNombre(valor: string): string {
  return valor.trim().toLocaleLowerCase("es-AR");
}

export async function buscarClienteAction(
  telefono: string,
): Promise<{ id: number; nombre: string } | null> {
  const lavaderoId = await requireLavaderoId();
  return buscarClientePorTelefono(getDb(), lavaderoId, telefono);
}

export async function crearPedidoAction(
  _prevState: EstadoCrearPedido | null,
  formData: FormData,
): Promise<EstadoCrearPedido> {
  const lavaderoId = await requireLavaderoId();

  const nombre = String(formData.get("nombre") ?? "");
  const telefono = String(formData.get("telefono") ?? "");
  const totalRaw = String(formData.get("total") ?? "");
  const confirmarClienteId = String(
    formData.get("confirmarClienteId") ?? "",
  ).trim();
  const total = parsearMonto(totalRaw);
  if (nombre.trim().length === 0 || total === null) {
    return {
      ok: false,
      codigo: "DATOS_INVALIDOS",
      mensaje: mensajeDeError("DATOS_INVALIDOS"),
    };
  }

  const db = getDb();
  if (telefono.trim() !== "") {
    const existente = await buscarClientePorTelefono(db, lavaderoId, telefono);
    if (
      existente &&
      normalizarNombre(existente.nombre) !== normalizarNombre(nombre) &&
      confirmarClienteId !== String(existente.id)
    ) {
      return {
        ok: false,
        conflictoTelefono: {
          clienteId: existente.id,
          clienteNombre: existente.nombre,
        },
      };
    }
  }

  let creadoId: number;
  try {
    const creado = await crearPedido(db, lavaderoId, {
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
