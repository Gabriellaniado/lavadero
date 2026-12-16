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
};

export function ControlesEstado({
  pedidoId,
  estado,
  saldo,
  tienePagosVigentes,
  avisoHref,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conservarErrorEnRefreshRef = useRef(false);

  useEffect(() => {
    setConfirmandoCancelar(false);
    if (conservarErrorEnRefreshRef.current) {
      conservarErrorEnRefreshRef.current = false;
      return;
    }
    setError(null);
  }, [estado, saldo, tienePagosVigentes]);

  const tieneSaldo = saldo > 0;
  const puedeCancelar =
    (estado === "recibido" || estado === "listo") && !tienePagosVigentes;
  const cobrarHref = `/pedidos/${pedidoId}/cobrar`;
  const pagosHref = `/pedidos/${pedidoId}/pagos`;

  function ejecutar(accion: (id: number) => Promise<ResultadoAccion>) {
    conservarErrorEnRefreshRef.current = false;
    setError(null);
    startTransition(async () => {
      try {
        const resultado = await accion(pedidoId);
        if (!resultado.ok) {
          setError(resultado.mensaje);
          setConfirmandoCancelar(false);
          conservarErrorEnRefreshRef.current = true;
          router.refresh();
          return;
        }
        setConfirmandoCancelar(false);
      } catch {
        setError(ERROR_RED);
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
              <Link
                href={cobrarHref}
                className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white tabular-nums shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                Cobrar {formatearPesos(saldo)}
              </Link>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => ejecutar(entregarAction)}
                className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                {isPending ? "Entregando..." : "Entregar"}
              </button>
            )}

            {avisoHref ? (
              <a
                href={avisoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-base font-semibold text-emerald-900 transition-[transform,background-color] duration-150 ease-out hover:bg-emerald-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-5 w-5 shrink-0 text-emerald-700"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 2.5a7.5 7.5 0 0 0-6.5 11.24L2.5 17.5l3.9-.98A7.5 7.5 0 1 0 10 2.5Z" />
                </svg>
                <span>Avisarle que está lista</span>
              </a>
            ) : (
              <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center text-sm text-neutral-600">
                No se le puede avisar: el cliente no dejó teléfono
              </p>
            )}
          </>
        ) : null}

        {estado === "entregado" && tieneSaldo ? (
          <Link
            href={cobrarHref}
            className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white tabular-nums shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            Cobrar {formatearPesos(saldo)}
          </Link>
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
                  setConfirmandoCancelar(true);
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl px-2 text-base font-medium text-red-700 underline decoration-red-700/40 underline-offset-4 transition-colors duration-150 hover:text-red-900 hover:decoration-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Cancelar pedido
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
