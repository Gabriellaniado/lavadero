import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { clientes, lavaderos, pedidos } from "@/db/schema";
import { ErrorDominio } from "@/lib/errors";
import { normalizarTelefono } from "@/lib/telefono";

const MAX_INT4 = 2147483647;

export async function crearPedido(
  db: Db,
  lavaderoId: number,
  datos: { nombre: string; telefono?: string; total: number },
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
    if (nombre.length === 0) {
      throw new ErrorDominio("DATOS_INVALIDOS");
    }

    if (
      !Number.isInteger(datos.total) ||
      datos.total <= 0 ||
      datos.total > MAX_INT4
    ) {
      throw new ErrorDominio("DATOS_INVALIDOS");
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
      const [existente] = await tx
        .select({ id: clientes.id })
        .from(clientes)
        .where(
          and(
            eq(clientes.lavaderoId, lavaderoId),
            eq(clientes.telefono, telefonoNormalizado),
          ),
        )
        .limit(1);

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

    return { id: creado.id, numero: creado.numero };
  });
}

export async function buscarClientePorTelefono(
  db: Db,
  lavaderoId: number,
  telefono: string,
): Promise<{ id: number; nombre: string } | null> {
  const normalizado = normalizarTelefono(telefono);
  if (!normalizado) {
    return null;
  }

  const [cliente] = await db
    .select({
      id: clientes.id,
      nombre: clientes.nombre,
    })
    .from(clientes)
    .where(
      and(
        eq(clientes.lavaderoId, lavaderoId),
        eq(clientes.telefono, normalizado),
      ),
    )
    .limit(1);

  return cliente ?? null;
}
