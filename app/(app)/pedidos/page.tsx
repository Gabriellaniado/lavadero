import Link from "next/link";
import { BuscadorPedidos } from "@/components/lista/BuscadorPedidos";
import { ListaPedidos } from "@/components/lista/ListaPedidos";
import { PestanasEstado } from "@/components/lista/PestanasEstado";
import { getDb } from "@/db/client";
import { estadoEnum, type Estado } from "@/db/schema";
import { contarPedidosPorEstado, listarPedidos } from "@/lib/pedidos/buscar";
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

  const db = getDb();
  const [pedidos, conteos] = await Promise.all([
    listarPedidos(db, lavaderoId, { estado, texto }),
    contarPedidosPorEstado(db, lavaderoId),
  ]);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Pedidos
        </h1>
        <Link
          href="/pedidos/nuevo"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-sky-700 px-4 py-2 text-base font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98]"
        >
          + Nuevo
        </Link>
      </div>

      <BuscadorPedidos estado={estado} valorInicial={texto ?? ""} />
      <PestanasEstado estadoActual={estado} texto={texto} conteos={conteos} />
      <ListaPedidos pedidos={pedidos} hayFiltro={Boolean(estado || texto)} />
    </section>
  );
}
