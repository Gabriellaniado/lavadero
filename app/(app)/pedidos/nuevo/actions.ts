"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import { type CodigoError, ErrorDominio } from "@/lib/errors";
import { esMedioValido } from "@/lib/medios";
import { parsearMonto } from "@/lib/monto";
import { crearPedido } from "@/lib/pedidos/crear";
import { requireLavaderoId } from "@/lib/session";
import { normalizarTelefono } from "@/lib/telefono";

export type CampoNuevoPedido =
  | "nombre"
  | "telefono"
  | "total"
  | "senia"
  | "medio";

export type EstadoCrearPedido =
  | { ok: true }
  | {
      ok: false;
      codigo: CodigoError;
      mensaje: string;
      campo?: CampoNuevoPedido;
    };

function errorDeCampo(
  campo: CampoNuevoPedido,
  mensaje: string,
): EstadoCrearPedido {
  return {
    ok: false,
    codigo: "DATOS_INVALIDOS",
    campo,
    mensaje,
  };
}

export async function crearPedidoAction(
  _prevState: EstadoCrearPedido | null,
  formData: FormData,
): Promise<EstadoCrearPedido> {
  const lavaderoId = await requireLavaderoId();

  const nombre = String(formData.get("nombre") ?? "");
  if (nombre.trim().length === 0) {
    return errorDeCampo("nombre", "Escribí el nombre del cliente.");
  }

  const telefono = String(formData.get("telefono") ?? "");
  if (telefono.trim() !== "" && normalizarTelefono(telefono.trim()) === null) {
    return errorDeCampo(
      "telefono",
      "Revisá el teléfono, por ejemplo 11 2345-6789.",
    );
  }

  const totalRaw = String(formData.get("total") ?? "");
  const total = parsearMonto(totalRaw);
  if (total === null) {
    return errorDeCampo(
      "total",
      "Escribí el total sólo con números, por ejemplo 5.000.",
    );
  }

  const seniaRaw = String(formData.get("senia") ?? "").trim();
  let senia: { monto: number; medio: Medio } | undefined;
  if (seniaRaw !== "") {
    const monto = parsearMonto(seniaRaw);
    if (monto === null) {
      return errorDeCampo(
        "senia",
        "Escribí la seña sólo con números, por ejemplo 3.000.",
      );
    }
    const medioRaw = String(formData.get("medio") ?? "").trim();
    if (medioRaw === "" || !esMedioValido(medioRaw)) {
      return errorDeCampo("medio", "Elegí cómo te pagó.");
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
