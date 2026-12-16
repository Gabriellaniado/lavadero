"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ERROR_RED } from "../formato";
import { anularPagoAction } from "./actions";

export function BotonAnularPago({
  pedidoId,
  pagoId,
}: {
  pedidoId: number;
  pagoId: number;
}) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirmar() {
    setError(null);
    startTransition(async () => {
      try {
        const resultado = await anularPagoAction(pedidoId, pagoId);
        if (!resultado.ok) {
          setError(resultado.mensaje);
          setConfirmando(false);
          router.refresh();
          return;
        }
        setConfirmando(false);
        router.refresh();
      } catch {
        setError(ERROR_RED);
        setConfirmando(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-2">
      {confirmando ? (
        <div className="space-y-2.5 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-medium text-red-900">
            ¿Seguro que querés anular este pago?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleConfirmar}
              disabled={isPending}
              className="flex min-h-[44px] items-center justify-center rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-out hover:bg-red-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {isPending ? "Anulando..." : "Confirmar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              disabled={isPending}
              className="flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-800 transition-[transform,background-color] duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setConfirmando(true);
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-[transform,background-color] duration-150 ease-out hover:bg-red-50 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            Anular
          </button>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-900"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
