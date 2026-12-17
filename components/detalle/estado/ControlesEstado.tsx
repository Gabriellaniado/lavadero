"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Estado } from "@/db/schema";
import type { ResultadoAccion } from "@/lib/errors";
import { ERROR_RED, formatearPesos } from "../formato";
import {
  cancelarAction,
  entregarAction,
  marcarListoAction,
} from "./actions";

type Props = {
  pedidoId: number;
  estado: Estado;
  saldo: number;
  tienePagosVigentes: boolean;
  avisoHref: string | null;
  cliente: string;
};

export function ControlesEstado({
  pedidoId,
  estado,
  saldo,
  tienePagosVigentes,
  avisoHref,
  cliente,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmandoEntregar, setConfirmandoEntregar] = useState(false);
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conservarErrorEnRefreshRef = useRef(false);

  useEffect(() => {
    setConfirmandoEntregar(false);
    setConfirmandoCancelar(false);
    if (conservarErrorEnRefreshRef.current) {
      conservarErrorEnRefreshRef.current = false;
      return;
    }
    setError(null);
  }, [estado, saldo, tienePagosVigentes]);

  const tieneSaldo = saldo > 0;
  const estadoCancelable = estado === "recibido" || estado === "listo";
  const puedeCancelar = estadoCancelable && !tienePagosVigentes;
  const bloqueadoCancelarPorPagos = estadoCancelable && tienePagosVigentes;
  const cobrarHref = `/pedidos/${pedidoId}/cobrar`;
  const pagosHref = `/pedidos/${pedidoId}/pagos`;
  const botonAviso = avisoHref ? (
    <a
      href={avisoHref}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-base font-semibold text-emerald-900 transition-[transform,background-color] duration-150 ease-out hover:bg-emerald-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-5 w-5 shrink-0 text-emerald-700"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 1.67c2.2 0 4.26.86 5.82 2.42a8.22 8.22 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c.01-4.54 3.7-8.24 8.26-8.24Zm-3.37 4.02c-.18 0-.47.07-.72.34-.25.27-.95.93-.95 2.27s.97 2.63 1.11 2.81c.14.18 1.91 2.92 4.63 4.09.65.28 1.15.45 1.54.57.65.21 1.24.18 1.71.11.52-.08 1.61-.66 1.84-1.29.23-.64.23-1.18.16-1.29-.07-.11-.25-.18-.52-.32-.27-.14-1.61-.79-1.86-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.15-.42-2.19-1.35-.81-.72-1.36-1.62-1.52-1.89-.16-.27-.02-.42.12-.55.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.02-.22-.53-.45-.46-.61-.47h-.52Z" />
      </svg>
      <span>Avisarle que está lista</span>
    </a>
  ) : null;

  function ejecutar(accion: (id: number) => Promise<ResultadoAccion>) {
    conservarErrorEnRefreshRef.current = false;
    setError(null);
    startTransition(async () => {
      try {
        const resultado = await accion(pedidoId);
        if (!resultado.ok) {
          setError(resultado.mensaje);
          setConfirmandoEntregar(false);
          setConfirmandoCancelar(false);
          conservarErrorEnRefreshRef.current = true;
          router.refresh();
          return;
        }
        setConfirmandoEntregar(false);
        setConfirmandoCancelar(false);
      } catch {
        setError(ERROR_RED);
        setConfirmandoEntregar(false);
        setConfirmandoCancelar(false);
        conservarErrorEnRefreshRef.current = true;
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-base font-medium text-red-900"
        >
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        {estado === "recibido" ? (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() => ejecutar(marcarListoAction)}
              className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {isPending ? "Actualizando..." : "Ya está lista"}
            </button>
            {tieneSaldo ? (
              <Link
                href={cobrarHref}
                className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-sky-200 bg-sky-50/70 px-5 py-3 text-base font-semibold text-sky-900 transition-[transform,background-color] duration-150 ease-out hover:bg-sky-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                Cobrar
              </Link>
            ) : null}
          </>
        ) : null}

        {estado === "listo" ? (
          <>
            {tieneSaldo ? (
              <>
                {botonAviso}
                <Link
                  href={cobrarHref}
                  className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white tabular-nums shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                  Cobrar {formatearPesos(saldo)}
                </Link>
                {!avisoHref ? (
                  <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
                    No se le puede avisar: el cliente no dejó teléfono
                  </p>
                ) : null}
              </>
            ) : (
              <>
                {confirmandoEntregar ? (
                  <div
                    role="region"
                    aria-label="Confirmar entrega"
                    className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50 p-4"
                  >
                    <p className="text-base font-medium text-sky-950">
                      ¿Le entregaste la ropa a {cliente}?
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => ejecutar(entregarAction)}
                        className="flex min-h-[48px] items-center justify-center rounded-xl bg-sky-700 px-4 py-2.5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
                      >
                        {isPending ? "Entregando..." : "Sí, entregar"}
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setConfirmandoEntregar(false)}
                        className="flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base font-semibold text-neutral-800 transition-[transform,background-color] duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
                      >
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setError(null);
                      setConfirmandoCancelar(false);
                      setConfirmandoEntregar(true);
                    }}
                    className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
                  >
                    Entregar
                  </button>
                )}
                {botonAviso ?? (
                  <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
                    No se le puede avisar: el cliente no dejó teléfono
                  </p>
                )}
              </>
            )}
          </>
        ) : null}

        {estado === "entregado" ? (
          <>
            {tieneSaldo ? (
              <Link
                href={cobrarHref}
                className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white tabular-nums shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                Cobrar {formatearPesos(saldo)}
              </Link>
            ) : null}
            <Link
              href="/pedidos"
              className="flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-neutral-300 bg-white px-5 py-3.5 text-lg font-semibold text-neutral-800 transition-[transform,background-color] duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              Volver al inicio
            </Link>
          </>
        ) : null}
      </div>

      <div className="border-t border-neutral-200 pt-4">
        {puedeCancelar && confirmandoCancelar ? (
          <div
            role="region"
            aria-label="Confirmar cancelación"
            className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4"
          >
            <p className="text-base font-medium text-red-900">
              ¿Seguro que querés cancelar este pedido?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => ejecutar(cancelarAction)}
                className="flex min-h-[48px] items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-out hover:bg-red-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                {isPending ? "Cancelando..." : "Sí, cancelar"}
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmandoCancelar(false)}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base font-semibold text-neutral-800 transition-[transform,background-color] duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                No, volver
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={pagosHref}
              className="inline-flex min-h-[44px] items-center rounded-xl px-2 text-base font-medium text-sky-700 underline decoration-sky-700/40 underline-offset-4 transition-colors duration-150 hover:text-sky-900 hover:decoration-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              Ver pagos
            </Link>

            {puedeCancelar ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setConfirmandoEntregar(false);
                  setConfirmandoCancelar(true);
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl px-2 text-base font-medium text-red-700 underline decoration-red-700/40 underline-offset-4 transition-colors duration-150 hover:text-red-900 hover:decoration-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Cancelar pedido
              </button>
            ) : bloqueadoCancelarPorPagos ? (
              <p className="text-sm text-neutral-600">
                Para cancelar, anulá antes los pagos.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
