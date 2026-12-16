"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import type { Medio } from "@/db/schema";
import { ERROR_RED, formatearPesos } from "../formato";
import { registrarPagoAction } from "./actions";

type ModoPago = "todo" | "parte";

const OPCIONES_MEDIO: ReadonlyArray<{
  valor: Medio;
  etiqueta: string;
  emoji: string;
}> = [
  { valor: "efectivo", etiqueta: "Efectivo", emoji: "💵" },
  { valor: "transferencia", etiqueta: "Transferencia", emoji: "🏦" },
  { valor: "mercado_pago", etiqueta: "Mercado Pago", emoji: "📱" },
  { valor: "tarjeta", etiqueta: "Tarjeta", emoji: "💳" },
];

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
  const [medio, setMedio] = useState<Medio>("efectivo");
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
    enviandoRef.current = true;
    setError(null);

    const montoAEnviar = modo === "todo" ? String(saldo) : montoTexto;

    startTransition(async () => {
      try {
        const resultado = await registrarPagoAction(pedidoId, {
          monto: montoAEnviar,
          medio,
        });
        if (!resultado.ok) {
          enviandoRef.current = false;
          setError(resultado.mensaje);
          router.refresh();
          return;
        }
        router.replace(`/pedidos/${pedidoId}`);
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
        <legend className="text-base font-semibold text-neutral-900">
          ¿Pagó todo o una parte?
        </legend>

        <div className="space-y-2.5">
          <label
            className={`flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100 ${
              modo === "todo"
                ? "border-sky-700 bg-sky-50/70 text-sky-950"
                : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300"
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
                    ? "border-sky-700 bg-sky-700"
                    : "border-neutral-300 bg-white"
                }`}
              >
                {modo === "todo" ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                ) : null}
              </span>
              <span className="text-lg font-semibold">Pagó todo</span>
            </span>
            <span className="text-lg font-bold tabular-nums text-sky-900">
              {formatearPesos(saldo)}
            </span>
          </label>

          <label
            className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100 ${
              modo === "parte"
                ? "border-sky-700 bg-sky-50/70 text-sky-950"
                : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300"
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
                  ? "border-sky-700 bg-sky-700"
                  : "border-neutral-300 bg-white"
              }`}
            >
              {modo === "parte" ? (
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
              ) : null}
            </span>
            <span className="text-lg font-semibold">Pagó una parte</span>
          </label>
        </div>

        {modo === "parte" ? (
          <div className="space-y-1.5 pt-1">
            <label
              htmlFor="pago-monto"
              className="block text-base font-semibold text-neutral-800"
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
              className="min-h-[52px] w-full rounded-2xl border-2 border-neutral-300 bg-white px-4 py-3 text-xl font-semibold text-neutral-900 tabular-nums placeholder:font-normal placeholder:text-neutral-400 focus:border-sky-700 focus:outline-none disabled:bg-neutral-100"
            />
          </div>
        ) : null}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-base font-semibold text-neutral-900">
          ¿Cómo pagó?
        </legend>

        <div className="grid grid-cols-2 gap-3">
          {OPCIONES_MEDIO.map((opcion) => {
            const seleccionado = medio === opcion.valor;
            return (
              <label
                key={opcion.valor}
                className={`flex min-h-[76px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-3 text-center transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.97] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100 ${
                  seleccionado
                    ? "border-sky-700 bg-sky-50/70 text-sky-950"
                    : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300"
                }`}
              >
                <input
                  type="radio"
                  name="medio"
                  value={opcion.valor}
                  checked={seleccionado}
                  onChange={() => setMedio(opcion.valor)}
                  className="sr-only"
                />
                <span aria-hidden="true" className="text-2xl leading-none">
                  {opcion.emoji}
                </span>
                <span className="text-base font-semibold leading-tight">
                  {opcion.etiqueta}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-base font-medium text-red-900"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white shadow-sm transition-[transform,background-color] duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100"
      >
        {isPending ? "Guardando..." : "Guardar pago"}
      </button>
    </form>
  );
}
