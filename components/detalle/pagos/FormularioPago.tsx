"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import type { Medio } from "@/db/schema";
import { registrarPagoAction } from "./actions";

const ERROR_RED = "No se pudo confirmar; revisá el historial antes de reintentar";

const OPCIONES_MEDIO: ReadonlyArray<{ valor: Medio; etiqueta: string }> = [
  { valor: "efectivo", etiqueta: "Efectivo" },
  { valor: "transferencia", etiqueta: "Transferencia" },
  { valor: "mercado_pago", etiqueta: "Mercado Pago" },
  { valor: "tarjeta", etiqueta: "Tarjeta" },
];

export function FormularioPago({
  pedidoId,
  saldo,
}: {
  pedidoId: number;
  saldo: number;
}) {
  const router = useRouter();
  const [montoTexto, setMontoTexto] = useState("");
  const [medio, setMedio] = useState<Medio>("efectivo");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        const resultado = await registrarPagoAction(pedidoId, {
          monto: montoTexto,
          medio,
        });
        if (!resultado.ok) {
          setError(resultado.mensaje);
          router.refresh();
          return;
        }
        setMontoTexto("");
      } catch {
        setError(ERROR_RED);
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="pago-monto"
            className="block text-sm font-medium text-neutral-700"
          >
            Monto ($)
          </label>
          <input
            id="pago-monto"
            name="monto"
            type="text"
            inputMode="numeric"
            required
            value={montoTexto}
            onChange={(e) => setMontoTexto(e.target.value)}
            placeholder={String(saldo)}
            disabled={isPending}
            className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="pago-medio"
            className="block text-sm font-medium text-neutral-700"
          >
            Medio de pago
          </label>
          <select
            id="pago-medio"
            name="medio"
            value={medio}
            onChange={(e) => setMedio(e.target.value as Medio)}
            disabled={isPending}
            className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none disabled:bg-neutral-100"
          >
            {OPCIONES_MEDIO.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {isPending ? "Registrando..." : "Registrar pago"}
      </button>
    </form>
  );
}
