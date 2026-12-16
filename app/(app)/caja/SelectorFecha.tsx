"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

type SelectorFechaProps = {
  fecha: string;
  hoy: string;
};

function esFechaNavegable(fecha: string): boolean {
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(fecha);
  if (!match) {
    return false;
  }
  return Number(match[1]) > 1900;
}

export function SelectorFecha({ fecha, hoy }: SelectorFechaProps) {
  const router = useRouter();
  const [valor, setValor] = useState(fecha);

  function navegar(nuevaFecha: string) {
    if (!esFechaNavegable(nuevaFecha)) {
      return;
    }
    router.push(`/caja?fecha=${encodeURIComponent(nuevaFecha)}`);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    navegar(valor);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3"
    >
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="fecha" className="text-xs font-medium text-neutral-600">
          Fecha
        </label>
        <input
          id="fecha"
          name="fecha"
          type="date"
          value={valor}
          onChange={(e) => {
            const nuevaFecha = e.target.value;
            setValor(nuevaFecha);
            navegar(nuevaFecha);
          }}
          className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
      >
        Ver
      </button>

      {fecha !== hoy ? (
        <button
          type="button"
          onClick={() => {
            setValor(hoy);
            router.push("/caja");
          }}
          className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Hoy
        </button>
      ) : null}
    </form>
  );
}
