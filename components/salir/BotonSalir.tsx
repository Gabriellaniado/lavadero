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
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-white/20 active:scale-[0.97]"
      >
        Salir
      </button>

      {confirmando ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirmar-salir-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-900 shadow-lg">
            <p
              id="confirmar-salir-titulo"
              className="text-lg font-semibold text-neutral-900"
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
                className="flex min-h-12 items-center justify-center rounded-xl bg-sky-700 px-4 py-2.5 text-base font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Sí, salir
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmando(false)}
                className="flex min-h-12 items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base font-semibold text-neutral-800 transition-colors duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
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
