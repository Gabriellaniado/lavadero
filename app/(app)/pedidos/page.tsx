import Link from "next/link";
import { BuscadorPedidos } from "@/components/lista/BuscadorPedidos";
import { ListaPedidos } from "@/components/lista/ListaPedidos";
import { PestanasEstado } from "@/components/lista/PestanasEstado";
import { getDb } from "@/db/client";
import { estadoEnum, type Estado } from "@/db/schema";
import { listarPedidos } from "@/lib/pedidos/buscar";
import { requireLavaderoId } from "@/lib/session";

export const dynamic = "force-dynamic";

const ESTADOS_VALIDOS: readonly Estado[] = estadoEnum.enumValues;

function parsearEstado(
  valor: string | string[] | undefined,
): Estado | undefined {
  if (typeof valor !== "string") return undefined;
  return ESTADOS_VALIDOS.includes(valor as Estado)
    ? (valor as Estado)
    : undefined;
}

function parsearTexto(
  valor: string | string[] | undefined,
): string | undefined {
  if (typeof valor !== "string") return undefined;
  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : undefined;
}

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string | string[]; q?: string | string[] }>;
}) {
  const lavaderoId = await requireLavaderoId();
  const params = await searchParams;
  const estado = parsearEstado(params.estado);
  const texto = parsearTexto(params.q);

  const pedidos = await listarPedidos(getDb(), lavaderoId, { estado, texto });

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Pedidos</h1>
        <Link
          href="/pedidos/nuevo"
          className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Nuevo
        </Link>
      </div>

      <BuscadorPedidos estado={estado} valorInicial={texto ?? ""} />
      <PestanasEstado estadoActual={estado} texto={texto} />
      <ListaPedidos pedidos={pedidos} hayFiltro={Boolean(estado || texto)} />
    </section>
  );
}
