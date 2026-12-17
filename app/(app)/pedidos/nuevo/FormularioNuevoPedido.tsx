"use client";

import { useActionState, useState } from "react";
import { SelectorMedio } from "@/components/SelectorMedio";
import type { Medio } from "@/db/schema";
import { parsearMonto } from "@/lib/monto";
import { crearPedidoAction, type EstadoCrearPedido } from "./actions";

const CLASE_INPUT =
  "min-h-[52px] w-full rounded-full border border-tinta/15 bg-superficie px-5 py-3 text-base text-tinta shadow-suave placeholder:text-secundario focus:border-accion focus:ring-2 focus:ring-accion/20 focus:outline-none";

const CLASE_INPUT_ERROR =
  "min-h-[52px] w-full rounded-full border border-deuda bg-superficie px-5 py-3 text-base text-tinta shadow-suave placeholder:text-secundario focus:border-deuda focus:ring-2 focus:ring-deuda/20 focus:outline-none";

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
  const totalNumerico = parsearMonto(total);
  const seniaNumerica = parsearMonto(senia);
  const seniaSuperaTotal =
    totalNumerico !== null &&
    seniaNumerica !== null &&
    seniaNumerica > totalNumerico;

  const errorCampo = state && !state.ok ? state.campo : undefined;
  const mensajeError = state && !state.ok ? state.mensaje : null;
  const errorGeneral =
    mensajeError && (!errorCampo || (errorCampo === "medio" && !mostrarMedios))
      ? mensajeError
      : null;

  const seniaDescribedBy =
    [
      seniaSuperaTotal ? "aviso-senia-mayor" : null,
      errorCampo === "senia" ? "error-senia" : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <form action={formAction} noValidate className="space-y-5">
      <div className="space-y-1.5">
        <label
          htmlFor="nombre"
          className="block text-base font-semibold text-tinta"
        >
          Nombre
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          autoComplete="off"
          aria-invalid={errorCampo === "nombre" ? "true" : undefined}
          aria-describedby={errorCampo === "nombre" ? "error-nombre" : undefined}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre del cliente"
          className={errorCampo === "nombre" ? CLASE_INPUT_ERROR : CLASE_INPUT}
        />
        {errorCampo === "nombre" && mensajeError ? (
          <p
            id="error-nombre"
            role="alert"
            className="text-sm font-semibold text-deuda"
          >
            {mensajeError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="telefono"
          className="block text-base font-semibold text-tinta"
        >
          Teléfono{" "}
          <span className="font-normal text-tinta/75">(opcional)</span>
        </label>
        <input
          id="telefono"
          name="telefono"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          aria-invalid={errorCampo === "telefono" ? "true" : undefined}
          aria-describedby={
            errorCampo === "telefono" ? "error-telefono" : undefined
          }
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          placeholder="Ej: 11 2345-6789"
          className={
            errorCampo === "telefono" ? CLASE_INPUT_ERROR : CLASE_INPUT
          }
        />
        {errorCampo === "telefono" && mensajeError ? (
          <p
            id="error-telefono"
            role="alert"
            className="text-sm font-semibold text-deuda"
          >
            {mensajeError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="total"
          className="block text-base font-semibold text-tinta"
        >
          Total ($)
        </label>
        <input
          id="total"
          name="total"
          type="text"
          inputMode="numeric"
          required
          aria-invalid={errorCampo === "total" ? "true" : undefined}
          aria-describedby={errorCampo === "total" ? "error-total" : undefined}
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          placeholder="Ej: 5.000"
          className={`${
            errorCampo === "total" ? CLASE_INPUT_ERROR : CLASE_INPUT
          } tabular-nums`}
        />
        {errorCampo === "total" && mensajeError ? (
          <p
            id="error-total"
            role="alert"
            className="text-sm font-semibold text-deuda"
          >
            {mensajeError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="senia"
          className="block text-base font-semibold text-tinta"
        >
          Seña ($){" "}
          <span className="font-normal text-tinta/75">(opcional)</span>
        </label>
        <input
          id="senia"
          name="senia"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={
            errorCampo === "senia" || seniaSuperaTotal ? "true" : undefined
          }
          aria-describedby={seniaDescribedBy}
          value={senia}
          onChange={(e) => {
            const valor = e.target.value;
            setSenia(valor);
            if (valor.trim().length === 0) {
              setMedio(null);
            }
          }}
          placeholder="Ej: 2.000"
          className={`${
            errorCampo === "senia" || seniaSuperaTotal
              ? CLASE_INPUT_ERROR
              : CLASE_INPUT
          } tabular-nums`}
        />
        {seniaSuperaTotal ? (
          <p
            id="aviso-senia-mayor"
            aria-live="polite"
            className="text-sm font-semibold text-deuda"
          >
            La seña no puede ser mayor que el total.
          </p>
        ) : null}
        {errorCampo === "senia" && mensajeError ? (
          <p
            id="error-senia"
            role="alert"
            className="text-sm font-semibold text-deuda"
          >
            {mensajeError}
          </p>
        ) : null}
      </div>

      {mostrarMedios ? (
        <SelectorMedio
          value={medio}
          onChange={setMedio}
          legend="¿Cómo pagó la seña?"
          error={errorCampo === "medio" ? mensajeError : null}
        />
      ) : null}

      {errorGeneral ? (
        <p
          role="alert"
          className="rounded-2xl border border-deuda/25 bg-deuda/10 px-4 py-3 text-base font-medium text-deuda"
        >
          {errorGeneral}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="min-h-[54px] w-full rounded-full bg-accion px-5 py-3.5 text-lg font-bold text-white shadow-suave transition-colors duration-150 ease-out hover:bg-numero active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Guardar pedido"}
      </button>
    </form>
  );
}
