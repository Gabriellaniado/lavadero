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
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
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
    router.replace(construirUrl(nuevoTexto, estado));
  }

  function handleChange(nuevoValor: string) {
    setValor(nuevoValor);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      navegar(nuevoValor);
    }, 250);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    navegar(valor);
  }

  function handleLimpiar() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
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
          type="search"
          name="q"
          value={valor}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Buscar por #, cliente o teléfono"
          aria-label="Buscar pedidos"
          autoComplete="off"
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
        />
      </div>
      {valor ? (
        <button
          type="button"
          onClick={handleLimpiar}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Limpiar
        </button>
      ) : null}
    </form>
  );
}
