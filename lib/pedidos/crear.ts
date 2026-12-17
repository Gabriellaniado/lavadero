import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { clientes, lavaderos, type Medio, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { registrarPagoEnTx, validarDatosPago } from "@/lib/pagos";
import { normalizarTelefono } from "@/lib/telefono";

const MAX_INT4 = 2147483647;
const MAX_LARGO_NOMBRE = 120;

function normalizarNombre(valor: string): string {
  return valor.trim().toLocaleLowerCase("es-AR");
}

export async function crearPedido(
  db: Db,
  lavaderoId: number,
  datos: {
    nombre: string;
    telefono?: string;
    total: number;
    senia?: { monto: number; medio: Medio };
  },
): Promise<{ id: number; numero: number }> {
  return db.transaction(async (tx) => {
    const [lavadero] = await tx
      .select({ id: lavaderos.id })
      .from(lavaderos)
      .where(eq(lavaderos.id, lavaderoId))
      .for("update");

    if (!lavadero) {
      throw new ErrorDominio("NO_ENCONTRADO");
    }

    const nombre = datos.nombre.trim();
    if (nombre.length === 0 || nombre.length > MAX_LARGO_NOMBRE) {
      throw new ErrorDominio("DATOS_INVALIDOS");
    }

    if (
      !Number.isInteger(datos.total) ||
      datos.total <= 0 ||
      datos.total > MAX_INT4
    ) {
      throw new ErrorDominio("DATOS_INVALIDOS");
    }

    if (datos.senia !== undefined) {
      validarDatosPago(datos.senia);
      if (datos.senia.monto > datos.total) {
        throw new ErrorDominio("SUPERA_SALDO");
      }
    }

    const telefonoRaw = datos.telefono?.trim() ?? "";
    let telefonoNormalizado: string | null = null;
    if (telefonoRaw !== "") {
      telefonoNormalizado = normalizarTelefono(telefonoRaw);
      if (telefonoNormalizado === null) {
        throw new ErrorDominio("DATOS_INVALIDOS");
      }
    }

    let clienteId: number;
    if (telefonoNormalizado !== null) {
      const candidatos = await tx
        .select({ id: clientes.id, nombre: clientes.nombre })
        .from(clientes)
        .where(
          and(
            eq(clientes.lavaderoId, lavaderoId),
            eq(clientes.telefono, telefonoNormalizado),
          ),
        );

      const nombreNormalizado = normalizarNombre(nombre);
      const existente = candidatos.find(
        (c) => normalizarNombre(c.nombre) === nombreNormalizado,
      );

      if (existente) {
        clienteId = existente.id;
      } else {
        const [nuevoCliente] = await tx
          .insert(clientes)
          .values({
            lavaderoId,
            nombre,
            telefono: telefonoNormalizado,
          })
          .returning({ id: clientes.id });
        clienteId = nuevoCliente.id;
      }
    } else {
      const [nuevoCliente] = await tx
        .insert(clientes)
        .values({
          lavaderoId,
          nombre,
          telefono: null,
        })
        .returning({ id: clientes.id });
      clienteId = nuevoCliente.id;
    }

    const [ultimo] = await tx
      .select({
        maxNumero: sql<number>`coalesce(max(${pedidos.numero}), 0)::int`,
      })
      .from(pedidos)
      .where(eq(pedidos.lavaderoId, lavaderoId));

    const numero = Number(ultimo?.maxNumero ?? 0) + 1;

    const [creado] = await tx
      .insert(pedidos)
      .values({
        lavaderoId,
        clienteId,
        numero,
        total: datos.total,
        estado: "recibido",
      })
      .returning({ id: pedidos.id, numero: pedidos.numero });

    if (datos.senia !== undefined) {
      await registrarPagoEnTx(tx, lavaderoId, creado.id, datos.senia);
    }

    return { id: creado.id, numero: creado.numero };
  });
}
