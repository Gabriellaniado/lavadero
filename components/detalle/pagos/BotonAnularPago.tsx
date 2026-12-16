"use client";

import { useState, useTransition } from "react";
import { anularPagoAction } from "./actions";

export function BotonAnularPago({
  pedidoId,
  pagoId,
}: {
  pedidoId: number;
  pagoId: number;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirmar() {
    setError(null);
    startTransition(async () => {
      const resultado = await anularPagoAction(pedidoId, pagoId);
      if (!resultado.ok) {
        setError(resultado.mensaje);
        setConfirmando(false);
        return;
      }
      setConfirmando(false);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {confirmando ? (
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-600">¿Anular?</span>
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={isPending}
            className="rounded border border-red-600 bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {isPending ? "Anulando..." : "Confirmar"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmando(false)}
            disabled={isPending}
            className="rounded border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setError(null);
            setConfirmando(true);
          }}
          className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
        >
          Anular
        </button>
      )}

      {error ? (
        <p role="alert" className="text-right text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
