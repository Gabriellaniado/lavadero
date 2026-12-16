import Link from "next/link";
import type { Estado } from "@/db/schema";

type Pestana = {
  estado?: Estado;
  etiqueta: string;
};

const PESTANAS: readonly Pestana[] = [
  { etiqueta: "Todos" },
  { estado: "recibido", etiqueta: "Recibidos" },
  { estado: "listo", etiqueta: "Listos" },
  { estado: "entregado", etiqueta: "Entregados" },
  { estado: "cancelado", etiqueta: "Cancelados" },
];

type Props = {
  estadoActual?: Estado;
  texto?: string;
};

function hrefDePestana(estado?: Estado, texto?: string): string {
  const params = new URLSearchParams();
  if (estado) {
    params.set("estado", estado);
  }
  if (texto) {
    params.set("q", texto);
  }
  const query = params.toString();
  return query ? `/pedidos?${query}` : "/pedidos";
}

export function PestanasEstado({ estadoActual, texto }: Props) {
  return (
    <nav
      aria-label="Filtrar por estado"
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1"
    >
      {PESTANAS.map((pestana) => {
        const activo = pestana.estado === estadoActual;
        return (
          <Link
            key={pestana.etiqueta}
            href={hrefDePestana(pestana.estado, texto)}
            aria-current={activo ? "page" : undefined}
            className={
              activo
                ? "shrink-0 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white"
                : "shrink-0 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            }
          >
            {pestana.etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
