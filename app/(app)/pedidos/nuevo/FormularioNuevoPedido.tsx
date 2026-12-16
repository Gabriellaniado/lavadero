"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ResultadoAccion } from "@/lib/errors";
import { buscarClienteAction, crearPedidoAction } from "./actions";

type ClienteSugerido = { id: number; nombre: string };

export function FormularioNuevoPedido() {
  const [state, formAction, isPending] = useActionState<
    ResultadoAccion | null,
    FormData
  >(crearPedidoAction, null);

  const [telefono, setTelefono] = useState("");
  const [nombre, setNombre] = useState("");
  const [total, setTotal] = useState("");
  const [clienteEncontrado, setClienteEncontrado] =
    useState<ClienteSugerido | null>(null);
  const [buscando, setBuscando] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busquedaSeqRef = useRef(0);
  const nombreAutocompletadoRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function ejecutarBusqueda(valor: string) {
    const seq = ++busquedaSeqRef.current;
    const limpio = valor.trim();

    if (limpio.length < 8) {
      setClienteEncontrado(null);
      setBuscando(false);
      return;
    }

    setBuscando(true);
    try {
      const cliente = await buscarClienteAction(limpio);
      if (seq !== busquedaSeqRef.current) {
        return;
      }

      setClienteEncontrado(cliente);
      if (cliente) {
        setNombre((actual) => {
          if (
            actual.trim() === "" ||
            actual === nombreAutocompletadoRef.current
          ) {
            nombreAutocompletadoRef.current = cliente.nombre;
            return cliente.nombre;
          }
          return actual;
        });
      }
    } catch {
      if (seq === busquedaSeqRef.current) {
        setClienteEncontrado(null);
      }
    } finally {
      if (seq === busquedaSeqRef.current) {
        setBuscando(false);
      }
    }
  }

  function handleTelefonoChange(valor: string) {
    setTelefono(valor);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    if (valor.trim().length < 8) {
      busquedaSeqRef.current += 1;
      setClienteEncontrado(null);
      setBuscando(false);
      return;
    }

    timerRef.current = setTimeout(() => {
      void ejecutarBusqueda(valor);
    }, 250);
  }

  function handleTelefonoBlur() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (telefono.trim().length >= 8) {
      void ejecutarBusqueda(telefono);
    }
  }

  function handleNombreChange(valor: string) {
    nombreAutocompletadoRef.current = null;
    setNombre(valor);
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1">
        <label
          htmlFor="telefono"
          className="block text-sm font-medium text-neutral-800"
        >
          Teléfono <span className="font-normal text-neutral-500">(opcional)</span>
        </label>
        <input
          id="telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={telefono}
          onChange={(e) => handleTelefonoChange(e.target.value)}
          onBlur={handleTelefonoBlur}
          placeholder="Ej: 11 2345-6789"
          className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
        />
        {buscando ? (
          <p className="text-xs text-neutral-500">Buscando cliente...</p>
        ) : clienteEncontrado ? (
          <div className="flex items-center justify-between gap-2 text-xs text-emerald-700">
            <span>Cliente encontrado: {clienteEncontrado.nombre}</span>
            {nombre.trim() !== clienteEncontrado.nombre ? (
              <button
                type="button"
                onClick={() => {
                  nombreAutocompletadoRef.current = clienteEncontrado.nombre;
                  setNombre(clienteEncontrado.nombre);
                }}
                className="font-medium underline"
              >
                Usar nombre
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="space-y-1">
        <label
          htmlFor="nombre"
          className="block text-sm font-medium text-neutral-800"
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
          onChange={(e) => handleNombreChange(e.target.value)}
          placeholder="Nombre del cliente"
          className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="total"
          className="block text-sm font-medium text-neutral-800"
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
          placeholder="Ej: 5000"
          className="w-full rounded-md border border-neutral-300 px-3 py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
        />
      </div>

      {state && !state.ok ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.mensaje}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-neutral-900 px-4 py-3 text-base font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Guardar pedido"}
      </button>
    </form>
  );
}
