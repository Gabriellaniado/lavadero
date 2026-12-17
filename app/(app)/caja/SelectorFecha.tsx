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
      className="flex flex-wrap items-end gap-2 rounded-tarjeta bg-superficie p-4 shadow-suave"
    >
      <div className="flex flex-1 flex-col gap-1">
        <label
          htmlFor="fecha"
          className="text-sm font-semibold text-tinta"
        >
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
          className="min-h-12 w-full rounded-full border border-tinta/15 bg-fondo/50 px-4 py-2 text-base text-tinta focus:border-accion focus:ring-2 focus:ring-accion/20 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="min-h-12 rounded-full bg-accion px-5 py-2 text-base font-bold text-white transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.97]"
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
          className="min-h-12 rounded-full border border-tinta/15 bg-superficie px-5 py-2 text-base font-semibold text-tinta transition-colors duration-150 ease-out hover:bg-burbuja-claro active:scale-[0.97]"
        >
          Hoy
        </button>
      ) : null}
    </form>
  );
}
