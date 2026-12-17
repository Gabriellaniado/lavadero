"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Estado } from "@/db/schema";

type Props = {
  estado?: Estado;
  valorInicial?: string;
};

function construirUrl(texto: string, estado?: Estado): string {
  const params = new URLSearchParams();
  if (estado) {
    params.set("estado", estado);
  }
  const limpio = texto.trim();
  if (limpio) {
    params.set("q", limpio);
  }
  const query = params.toString();
  return query ? `/pedidos?${query}` : "/pedidos";
}

export function BuscadorPedidos({ estado, valorInicial = "" }: Props) {
  const router = useRouter();
  const [valor, setValor] = useState(valorInicial);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const esperadoRef = useRef<string | null>(null);

  useEffect(() => {
    if (esperadoRef.current !== null) {
      if (valorInicial === esperadoRef.current) {
        esperadoRef.current = null;
      } else {
        return;
      }
    }
    if (
      timerRef.current !== null ||
      document.activeElement === inputRef.current
    ) {
      return;
    }
    setValor(valorInicial);
  }, [valorInicial]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function navegar(nuevoTexto: string) {
    const limpio = nuevoTexto.trim();
    if (esperadoRef.current !== null || limpio !== valorInicial) {
      esperadoRef.current = limpio;
    }
    router.replace(construirUrl(nuevoTexto, estado));
  }

  function handleChange(nuevoValor: string) {
    setValor(nuevoValor);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      navegar(nuevoValor);
    }, 250);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    navegar(valor);
  }

  function handleLimpiar() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setValor("");
    navegar("");
  }

  return (
    <form
      action="/pedidos"
      method="GET"
      onSubmit={handleSubmit}
      className="flex items-center gap-2"
      role="search"
    >
      {estado ? <input type="hidden" name="estado" value={estado} /> : null}
      <div className="relative flex-1">
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={valor}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Buscar por #, cliente o teléfono"
          aria-label="Buscar pedidos"
          autoComplete="off"
          className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
      </div>
      {valor ? (
        <button
          type="button"
          onClick={handleLimpiar}
          className="min-h-12 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-base font-medium text-slate-700 shadow-xs transition-colors duration-150 ease-out hover:bg-slate-100 active:scale-[0.97]"
        >
          Limpiar
        </button>
      ) : null}
    </form>
  );
}
