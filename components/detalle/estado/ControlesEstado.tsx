"use client";

import { useState, useTransition } from "react";
import type { Estado } from "@/db/schema";
import type { ResultadoAccion } from "@/lib/errors";
import {
  cancelarAction,
  entregarAction,
  marcarListoAction,
} from "./actions";

type Props = {
  pedidoId: number;
  estado: Estado;
  saldo: number;
};

export function ControlesEstado({ pedidoId, estado, saldo }: Props) {
  const [isPending, startTransition] = useTransition();
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const puedeMarcarListo = estado === "recibido";
  const puedeEntregar = estado === "listo";
  const puedeCancelar = estado === "recibido" || estado === "listo";
  const tieneSaldoPendiente = saldo > 0;

  if (!puedeMarcarListo && !puedeEntregar && !puedeCancelar) {
    return null;
  }

  function ejecutar(accion: (id: number) => Promise<ResultadoAccion>) {
    setError(null);
    startTransition(async () => {
      const resultado = await accion(pedidoId);
      if (!resultado.ok) {
        setError(resultado.mensaje);
        setConfirmandoCancelar(false);
        return;
      }
      setConfirmandoCancelar(false);
    });
  }

  return (
    <div className="space-y-3">
      {puedeMarcarListo ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => ejecutar(marcarListoAction)}
          className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Actualizando..." : "Marcar listo"}
        </button>
      ) : null}

      {puedeEntregar ? (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled={isPending || tieneSaldoPendiente}
            aria-describedby={
              tieneSaldoPendiente ? "motivo-entregar-deshabilitado" : undefined
            }
            onClick={() => ejecutar(entregarAction)}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
          >
            {isPending ? "Actualizando..." : "Entregar"}
          </button>
          {tieneSaldoPendiente ? (
            <p
              id="motivo-entregar-deshabilitado"
              className="text-xs text-amber-800"
            >
              No se puede entregar porque falta cobrar ${saldo}.
            </p>
          ) : null}
        </div>
      ) : null}

      {puedeCancelar ? (
        confirmandoCancelar ? (
          <div
            role="region"
            aria-label="Confirmar cancelación"
            className="space-y-2.5 rounded-lg border border-red-200 bg-red-50 p-3"
          >
            <p className="text-sm text-red-900">
              ¿Seguro que querés cancelar este pedido?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => ejecutar(cancelarAction)}
                className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Cancelando..." : "Sí, cancelar"}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmandoCancelar(false)}
                className="flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                No, volver
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setError(null);
              setConfirmandoCancelar(true);
            }}
            className="w-full rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancelar
          </button>
        )
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
