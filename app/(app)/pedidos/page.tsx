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
const PASO_ENTREGADOS = 10;
const MAX_VER = 1000;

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

function parsearVer(valor: string | string[] | undefined): number {
  if (typeof valor !== "string") return PASO_ENTREGADOS;
  const n = Number(valor.trim());
  if (n === Number.POSITIVE_INFINITY) return MAX_VER;
  if (!Number.isInteger(n) || n <= 0) return PASO_ENTREGADOS;
  return Math.min(Math.max(n, PASO_ENTREGADOS), MAX_VER);
}

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: string | string[];
    q?: string | string[];
    ver?: string | string[];
  }>;
}) {
  const lavaderoId = await requireLavaderoId();
  const params = await searchParams;
  const estado = parsearEstado(params.estado);
  const texto = parsearTexto(params.q);
  const ver = estado === "entregado" ? parsearVer(params.ver) : undefined;
  const filtro =
    ver !== undefined ? { estado, texto, limite: ver + 1 } : { estado, texto };

  const db = getDb();
  const [pedidos, conteos] = await Promise.all([
    listarPedidos(db, lavaderoId, filtro),
    contarPedidosPorEstado(db, lavaderoId),
  ]);

  let pedidosVisibles = pedidos;
  let verMasHref: string | undefined;
  if (ver !== undefined && pedidos.length > ver) {
    pedidosVisibles = pedidos.slice(0, ver);
    const verMasParams = new URLSearchParams();
    verMasParams.set("estado", "entregado");
    if (texto) {
      verMasParams.set("q", texto);
    }
    verMasParams.set("ver", String(ver + PASO_ENTREGADOS));
    verMasHref = `/pedidos?${verMasParams.toString()}`;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-[1px] text-tinta">
          Pedidos
        </h1>
        <Link
          href="/pedidos/nuevo"
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-accion px-4 py-2.5 text-sm font-bold tracking-wide uppercase text-white shadow-suave transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98]"
        >
          + Nuevo
        </Link>
      </div>

      <BuscadorPedidos estado={estado} valorInicial={texto ?? ""} />
      <PestanasEstado estadoActual={estado} texto={texto} conteos={conteos} />
      <ListaPedidos
        pedidos={pedidosVisibles}
        hayFiltro={Boolean(estado || texto)}
        verMasHref={verMasHref}
      />
    </section>
  );
}
