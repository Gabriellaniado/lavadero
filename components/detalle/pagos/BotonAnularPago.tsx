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
        <div className="space-y-2.5 rounded-2xl border border-deuda/25 bg-deuda/10 p-3.5">
          <p className="text-sm font-semibold text-deuda">
            ¿Seguro que querés anular este pago?
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleConfirmar}
              disabled={isPending}
              className="flex min-h-[44px] items-center justify-center rounded-full bg-deuda px-3 py-2 text-sm font-bold text-white transition-[transform,background-color] duration-150 ease-out hover:bg-deuda/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deuda disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {isPending ? "Anulando..." : "Confirmar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmando(false)}
              disabled={isPending}
              className="flex min-h-[44px] items-center justify-center rounded-full border border-tinta/15 bg-superficie px-3 py-2 text-sm font-semibold text-tinta transition-[transform,background-color] duration-150 ease-out hover:bg-fondo active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accion disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-deuda/30 bg-superficie px-4 py-2 text-sm font-semibold text-deuda transition-[transform,background-color] duration-150 ease-out hover:bg-deuda/10 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deuda motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            Anular
          </button>
        </div>
      )}

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-deuda/25 bg-deuda/10 px-3 py-2 text-sm font-medium text-deuda"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
