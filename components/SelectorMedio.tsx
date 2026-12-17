"use client";

import { ETIQUETAS_MEDIO } from "@/components/detalle/formato";
import type { Medio } from "@/db/schema";

export const OPCIONES_MEDIO: ReadonlyArray<{
  valor: Medio;
  etiqueta: string;
  emoji: string;
}> = [
  { valor: "efectivo", etiqueta: ETIQUETAS_MEDIO.efectivo, emoji: "💵" },
  {
    valor: "transferencia",
    etiqueta: ETIQUETAS_MEDIO.transferencia,
    emoji: "📱",
  },
  { valor: "tarjeta", etiqueta: ETIQUETAS_MEDIO.tarjeta, emoji: "💳" },
];

export function SelectorMedio({
  value,
  onChange,
  legend = "¿Cómo pagó?",
  error,
}: {
  value: Medio | null;
  onChange: (medio: Medio) => void;
  legend?: string;
  error?: string | null;
}) {
  const errorId = error ? "error-medio" : undefined;

  return (
    <fieldset className="space-y-3" aria-describedby={errorId}>
      <legend className="text-base font-semibold text-neutral-900">
        {legend}
      </legend>

      <div className="space-y-2.5">
        {OPCIONES_MEDIO.map((opcion) => {
          const seleccionado = value === opcion.valor;
          return (
            <label
              key={opcion.valor}
              className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-700 motion-reduce:transition-none motion-reduce:active:scale-100 ${
                seleccionado
                  ? "border-sky-700 bg-sky-50/70 text-sky-950"
                  : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300"
              }`}
            >
              <input
                ref={(el) => {
                  if (el) {
                    el.defaultChecked = seleccionado;
                  }
                }}
                type="radio"
                name="medio"
                value={opcion.valor}
                checked={seleccionado}
                onChange={() => onChange(opcion.valor)}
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

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-sm font-medium text-red-700"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
