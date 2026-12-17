"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Estado } from "@/db/schema";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";

type EstiloPestana = {
  punto: string;
  activo: string;
  inactivo: string;
  conteoActivo: string;
  conteoInactivo: string;
};

const ESTILO_PENDIENTES: EstiloPestana = {
  punto: "bg-sky-600",
  activo: "border-sky-700 bg-sky-700 text-white shadow-sm",
  inactivo: "border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
  conteoActivo: "bg-white/25 text-white",
  conteoInactivo: "bg-slate-100 text-slate-700",
};

const ESTILO_ESTADO: Record<Estado, EstiloPestana> = {
  recibido: {
    punto: "bg-amber-500",
    activo: "border-amber-600 bg-amber-600 text-white shadow-sm",
    inactivo: "border-slate-200 bg-white text-slate-700 hover:bg-amber-50",
    conteoActivo: "bg-white/25 text-white",
    conteoInactivo: "bg-amber-100 text-amber-800",
  },
  listo: {
    punto: "bg-emerald-500",
    activo: "border-emerald-600 bg-emerald-600 text-white shadow-sm",
    inactivo: "border-slate-200 bg-white text-slate-700 hover:bg-emerald-50",
    conteoActivo: "bg-white/25 text-white",
    conteoInactivo: "bg-emerald-100 text-emerald-800",
  },
  entregado: {
    punto: "bg-slate-400",
    activo: "border-slate-600 bg-slate-600 text-white shadow-sm",
    inactivo: "border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
    conteoActivo: "bg-white/25 text-white",
    conteoInactivo: "bg-slate-100 text-slate-700",
  },
  cancelado: {
    punto: "bg-rose-500",
    activo: "border-rose-600 bg-rose-600 text-white shadow-sm",
    inactivo: "border-slate-200 bg-white text-slate-700 hover:bg-rose-50",
    conteoActivo: "bg-white/25 text-white",
    conteoInactivo: "bg-rose-100 text-rose-800",
  },
};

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
          const estilo = pestana.estado
            ? ESTILO_ESTADO[pestana.estado]
            : ESTILO_PENDIENTES;
          const cantidad = pestana.estado
            ? conteos[pestana.estado]
            : conteos.recibido + conteos.listo;

          return (
            <Link
              key={pestana.etiqueta}
              href={hrefDePestana(pestana.estado, texto)}
              aria-current={activo ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ease-out active:scale-[0.97] ${
                activo ? estilo.activo : estilo.inactivo
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  activo ? "bg-white" : estilo.punto
                }`}
              />
              <span>{pestana.etiqueta}</span>
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
                  activo ? estilo.conteoActivo : estilo.conteoInactivo
                }`}
              >
                {cantidad}
              </span>
            </Link>
          );
        })}
      </nav>
      {buscandoEnTodos ? (
        <p className="text-sm text-slate-600">
          Resultados en todos los pedidos
        </p>
      ) : null}
    </div>
  );
}
