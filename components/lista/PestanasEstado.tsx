"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Estado } from "@/db/schema";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";

type Pestana = {
  estado?: Estado;
  etiqueta: string;
};

const PESTANAS: readonly Pestana[] = [
  { etiqueta: "Pendientes" },
  { estado: "recibido", etiqueta: ETIQUETA_ESTADO.recibido },
  { estado: "listo", etiqueta: ETIQUETA_ESTADO.listo },
  { estado: "entregado", etiqueta: ETIQUETA_ESTADO.entregado },
  { estado: "cancelado", etiqueta: ETIQUETA_ESTADO.cancelado },
];

type Props = {
  estadoActual?: Estado;
  texto?: string;
  conteos: Record<Estado, number>;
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

export function PestanasEstado({ estadoActual, texto, conteos }: Props) {
  const navRef = useRef<HTMLElement>(null);
  const buscandoEnTodos = Boolean(texto?.trim()) && !estadoActual;

  useEffect(() => {
    const activa = navRef.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    activa?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [estadoActual, buscandoEnTodos]);

  return (
    <div className="space-y-1.5">
      <nav
        ref={navRef}
        aria-label="Filtrar por estado"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
      >
        {PESTANAS.map((pestana) => {
          const activo = buscandoEnTodos
            ? false
            : pestana.estado === estadoActual;
          const cantidad = pestana.estado
            ? conteos[pestana.estado]
            : conteos.recibido + conteos.listo;

          return (
            <Link
              key={pestana.etiqueta}
              href={hrefDePestana(pestana.estado, texto)}
              aria-current={activo ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-suave transition-colors duration-150 ease-out active:scale-[0.97] ${
                activo
                  ? "bg-tinta text-superficie"
                  : "bg-superficie text-tinta hover:bg-burbuja-claro"
              }`}
            >
              <span>{pestana.etiqueta}</span>{" "}
              <span className="tabular-nums">{cantidad}</span>
            </Link>
          );
        })}
      </nav>
      {buscandoEnTodos ? (
        <p className="text-sm text-tinta/75">
          Resultados en todos los pedidos
        </p>
      ) : null}
    </div>
  );
}
