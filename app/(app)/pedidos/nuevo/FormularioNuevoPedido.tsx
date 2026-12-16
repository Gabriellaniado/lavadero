"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  buscarClienteAction,
  crearPedidoAction,
  type EstadoCrearPedido,
} from "./actions";

type ClienteSugerido = { id: number; nombre: string };
type ConflictoTelefono = { clienteId: number; clienteNombre: string };

export function FormularioNuevoPedido() {
  const [state, formAction, isPending] = useActionState<
    EstadoCrearPedido | null,
    FormData
  >(crearPedidoAction, null);

  const [telefono, setTelefono] = useState("");
  const [nombre, setNombre] = useState("");
  const [total, setTotal] = useState("");
  const [clienteEncontrado, setClienteEncontrado] =
    useState<ClienteSugerido | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [conflicto, setConflicto] = useState<ConflictoTelefono | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busquedaSeqRef = useRef(0);
  const nombreAutocompletadoRef = useRef<string | null>(null);
  const telefonoInputRef = useRef<HTMLInputElement>(null);
  const enfocarTelefonoRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state && !state.ok && "conflictoTelefono" in state) {
      setConflicto(state.conflictoTelefono);
    } else {
      setConflicto(null);
    }
  }, [state]);

  useEffect(() => {
    if (!conflicto && enfocarTelefonoRef.current) {
      enfocarTelefonoRef.current = false;
      telefonoInputRef.current?.focus();
    }
  }, [conflicto]);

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
      } else if (nombreAutocompletadoRef.current !== null) {
        const autocompletado = nombreAutocompletadoRef.current;
        nombreAutocompletadoRef.current = null;
        setNombre((actual) => (actual === autocompletado ? "" : actual));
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

  if (conflicto) {
    return (
      <div className="space-y-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
        <p className="text-lg font-semibold leading-snug text-neutral-900">
          Ese teléfono es de {conflicto.clienteNombre}. ¿Es la misma persona?
        </p>

        <div className="space-y-3">
          <form action={formAction}>
            <input type="hidden" name="telefono" value={telefono} />
            <input type="hidden" name="nombre" value={nombre} />
            <input type="hidden" name="total" value={total} />
            <input
              type="hidden"
              name="confirmarClienteId"
              value={String(conflicto.clienteId)}
            />
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[52px] w-full rounded-2xl bg-sky-700 px-5 py-3.5 text-lg font-semibold text-white transition-colors duration-150 ease-out hover:bg-sky-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Guardando..." : `Sí, es ${conflicto.clienteNombre}`}
            </button>
          </form>

          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              enfocarTelefonoRef.current = true;
              setConflicto(null);
            }}
            className="min-h-[52px] w-full rounded-2xl border border-neutral-300 bg-white px-5 py-3.5 text-lg font-semibold text-neutral-800 transition-colors duration-150 ease-out hover:bg-neutral-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            No, cambiar el teléfono
          </button>
        </div>
      </div>
    );
  }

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
          onChange={(e) => handleNombreChange(e.target.value)}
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
          ref={telefonoInputRef}
          id="telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={telefono}
          onChange={(e) => handleTelefonoChange(e.target.value)}
          onBlur={handleTelefonoBlur}
          placeholder="Ej: 11 2345-6789"
          className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-lg text-neutral-900 placeholder:text-neutral-400 focus:border-sky-700 focus:ring-2 focus:ring-sky-700/20 focus:outline-none"
        />
        {buscando ? (
          <p className="text-sm text-neutral-500">Buscando cliente...</p>
        ) : clienteEncontrado ? (
          <div className="flex items-center justify-between gap-2 text-sm text-emerald-700">
            <span>Cliente encontrado: {clienteEncontrado.nombre}</span>
            {nombre.trim() !== clienteEncontrado.nombre ? (
              <button
                type="button"
                onClick={() => {
                  nombreAutocompletadoRef.current = clienteEncontrado.nombre;
                  setNombre(clienteEncontrado.nombre);
                }}
                className="font-semibold underline transition-colors hover:text-emerald-900"
              >
                Usar nombre
              </button>
            ) : null}
          </div>
        ) : null}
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

      {state && !state.ok && "mensaje" in state ? (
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
