"use client";

import { useState, useTransition } from "react";
import { cerrarSesion } from "./actions";

export function BotonSalir() {
  const [confirmando, setConfirmando] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-fondo/25 bg-fondo/10 px-4 py-2 text-sm font-semibold text-fondo transition-colors duration-150 ease-out hover:bg-fondo/20 active:scale-[0.97]"
      >
        Salir
      </button>

      {confirmando ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmar-salir-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-tarjeta bg-superficie p-6 text-tinta shadow-tarjeta">
            <p
              id="confirmar-salir-titulo"
              className="text-lg font-bold text-tinta"
            >
              ¿Querés cerrar la sesión?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    await cerrarSesion();
                  });
                }}
                className="flex min-h-12 items-center justify-center rounded-full bg-accion px-4 py-2.5 text-base font-bold text-white transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Sí, salir
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmando(false)}
                className="flex min-h-12 items-center justify-center rounded-full border border-tinta/15 bg-superficie px-4 py-2.5 text-base font-semibold text-tinta transition-colors duration-150 ease-out hover:bg-fondo active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                No
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
