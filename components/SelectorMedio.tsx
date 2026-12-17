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
      <legend className="text-base font-semibold text-tinta">
        {legend}
      </legend>

      <div className="space-y-2.5">
        {OPCIONES_MEDIO.map((opcion) => {
          const seleccionado = value === opcion.valor;
          return (
            <label
              key={opcion.valor}
              className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-full border-2 px-5 py-3.5 shadow-suave transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accion motion-reduce:transition-none motion-reduce:active:scale-100 ${
                seleccionado
                  ? "border-accion bg-burbuja-claro text-tinta"
                  : "border-tinta/10 bg-superficie text-tinta hover:border-accion/40"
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
          className="text-sm font-semibold text-deuda"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
