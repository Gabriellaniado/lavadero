"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import { SelectorMedio } from "@/components/SelectorMedio";
import type { Medio } from "@/db/schema";
import { parsearMonto } from "@/lib/monto";
import { ERROR_RED, formatearPesos } from "../formato";
import { registrarPagoAction } from "./actions";

type ModoPago = "todo" | "parte";

export function FormularioPago({
  pedidoId,
  saldo,
}: {
  pedidoId: number;
  saldo: number;
}) {
  const router = useRouter();
  const [modo, setModo] = useState<ModoPago>("todo");
  const [montoTexto, setMontoTexto] = useState("");
  const [medio, setMedio] = useState<Medio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const montoInputRef = useRef<HTMLInputElement>(null);
  const enviandoRef = useRef(false);

  useEffect(() => {
    if (modo === "parte") {
      montoInputRef.current?.focus();
    }
  }, [modo]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviandoRef.current) return;
    if (medio === null) {
      setError("Elegí cómo te pagó.");
      return;
    }

    const medioElegido = medio;
    enviandoRef.current = true;
    setError(null);

    const montoAEnviar = modo === "todo" ? String(saldo) : montoTexto;
    const montoCobrado = modo === "todo" ? saldo : parsearMonto(montoTexto);

    startTransition(async () => {
      try {
        const resultado = await registrarPagoAction(pedidoId, {
          monto: montoAEnviar,
          medio: medioElegido,
        });
        if (!resultado.ok) {
          enviandoRef.current = false;
          setError(resultado.mensaje);
          router.refresh();
          return;
        }
        const destino =
          montoCobrado !== null
            ? `/pedidos/${pedidoId}?cobrado=${montoCobrado}&medio=${medioElegido}`
            : `/pedidos/${pedidoId}`;
        router.replace(destino);
      } catch {
        enviandoRef.current = false;
        setError(ERROR_RED);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold text-tinta">
          ¿Pagó todo o una parte?
        </legend>

        <div className="space-y-2.5">
          <label
            className={`flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-full border-2 px-5 py-3.5 shadow-suave transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accion motion-reduce:transition-none motion-reduce:active:scale-100 ${
              modo === "todo"
                ? "border-accion bg-burbuja-claro text-tinta"
                : "border-tinta/10 bg-superficie text-tinta hover:border-accion/40"
            }`}
          >
            <input
              type="radio"
              name="modoPago"
              value="todo"
              checked={modo === "todo"}
              onChange={() => {
                setModo("todo");
                setError(null);
              }}
              className="sr-only"
            />
            <span className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  modo === "todo"
                    ? "border-accion bg-accion"
                    : "border-tinta/25 bg-superficie"
                }`}
              >
                {modo === "todo" ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                ) : null}
              </span>
              <span className="text-base font-semibold">Pagó todo</span>
            </span>
            <span className="text-base font-bold tabular-nums text-numero">
              {formatearPesos(saldo)}
            </span>
          </label>

          <label
            className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-full border-2 px-5 py-3.5 shadow-suave transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accion motion-reduce:transition-none motion-reduce:active:scale-100 ${
              modo === "parte"
                ? "border-accion bg-burbuja-claro text-tinta"
                : "border-tinta/10 bg-superficie text-tinta hover:border-accion/40"
            }`}
          >
            <input
              type="radio"
              name="modoPago"
              value="parte"
              checked={modo === "parte"}
              onChange={() => {
                setModo("parte");
                setError(null);
              }}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                modo === "parte"
                  ? "border-accion bg-accion"
                  : "border-tinta/25 bg-superficie"
              }`}
            >
              {modo === "parte" ? (
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
              ) : null}
            </span>
            <span className="text-base font-semibold">Pagó una parte</span>
          </label>
        </div>

        {modo === "parte" ? (
          <div className="space-y-1.5 pt-1">
            <label
              htmlFor="pago-monto"
              className="block text-base font-semibold text-tinta"
            >
              ¿Cuánto pagó?
            </label>
            <input
              ref={montoInputRef}
              id="pago-monto"
              name="monto"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={montoTexto}
              onChange={(e) => setMontoTexto(e.target.value)}
              placeholder="Ej: 5.000"
              disabled={isPending}
              className="min-h-[52px] w-full rounded-full border-2 border-tinta/15 bg-superficie px-5 py-3 text-xl font-semibold text-tinta tabular-nums shadow-suave placeholder:font-normal placeholder:text-secundario focus:border-accion focus:outline-none disabled:bg-fondo"
            />
          </div>
        ) : null}
      </fieldset>

      <SelectorMedio
        value={medio}
        onChange={(nuevoMedio) => {
          setMedio(nuevoMedio);
          setError(null);
        }}
      />

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-deuda/25 bg-deuda/10 px-4 py-3.5 text-base font-medium text-deuda"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-accion px-5 py-3.5 text-lg font-bold text-white shadow-suave transition-[transform,background-color] duration-150 ease-out hover:bg-numero active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accion disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        {isPending ? "Guardando..." : "Guardar pago"}
      </button>
    </form>
  );
}
