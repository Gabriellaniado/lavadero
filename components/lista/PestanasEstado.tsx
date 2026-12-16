import Link from "next/link";
import type { Estado } from "@/db/schema";

type Pestana = {
  estado?: Estado;
  etiqueta: string;
};

const PESTANAS: readonly Pestana[] = [
  { etiqueta: "Todos" },
  { estado: "recibido", etiqueta: "Llegaron" },
  { estado: "listo", etiqueta: "Listos" },
  { estado: "entregado", etiqueta: "Se fueron" },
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
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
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
                ? "inline-flex min-h-11 shrink-0 items-center rounded-full bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 ease-out active:scale-[0.97]"
                : "inline-flex min-h-11 shrink-0 items-center rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition-colors duration-150 ease-out hover:bg-neutral-100 active:scale-[0.97]"
            }
          >
            {pestana.etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
