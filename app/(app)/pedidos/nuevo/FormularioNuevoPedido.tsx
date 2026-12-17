"use client";

import { useActionState, useState } from "react";
import { SelectorMedio } from "@/components/SelectorMedio";
import type { Medio } from "@/db/schema";
import { crearPedidoAction, type EstadoCrearPedido } from "./actions";

export function FormularioNuevoPedido() {
  const [state, formAction, isPending] = useActionState<
    EstadoCrearPedido | null,
    FormData
  >(crearPedidoAction, null);

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [total, setTotal] = useState("");
  const [senia, setSenia] = useState("");
  const [medio, setMedio] = useState<Medio | null>(null);

  const mostrarMedios = senia.trim().length > 0;

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-1.5">
        <label
          htmlFor="nombre"
          className="block text-base font-semibold text-neutral-900"
        >
          Nombre
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          autoComplete="name"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre del cliente"
          className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-lg text-neutral-900 placeholder:text-neutral-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="telefono"
          className="block text-base font-semibold text-neutral-900"
        >
          Teléfono{" "}
          <span className="font-normal text-neutral-500">(opcional)</span>
        </label>
        <input
          id="telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          placeholder="Ej: 11 2345-6789"
          className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-lg text-neutral-900 placeholder:text-neutral-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="total"
          className="block text-base font-semibold text-neutral-900"
        >
          Total ($)
        </label>
        <input
          id="total"
          name="total"
          type="text"
          inputMode="numeric"
          required
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          placeholder="Ej: 5.000"
          className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-lg tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="senia"
          className="block text-base font-semibold text-neutral-900"
        >
          Seña ($){" "}
          <span className="font-normal text-neutral-500">(opcional)</span>
        </label>
        <input
          id="senia"
          name="senia"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={senia}
          onChange={(e) => {
            const valor = e.target.value;
            setSenia(valor);
            if (valor.trim().length === 0) {
              setMedio(null);
            }
          }}
          placeholder="Ej: 2.000"
          className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-lg tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
      </div>

      {mostrarMedios ? (
        <SelectorMedio
          value={medio}
          onChange={setMedio}
          legend="¿Cómo pagó la seña?"
        />
      ) : null}

      {state && !state.ok ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {state.mensaje}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="min-h-[54px] w-full rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Guardar pedido"}
      </button>
    </form>
  );
}
