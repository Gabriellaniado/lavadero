import { getDb } from "@/db/client";
import type { Medio } from "@/db/schema";
import { type Caja, cajaDelDia } from "@/lib/caja";
import { ErrorDominio } from "@/lib/errors";
import { requireLavaderoId } from "@/lib/session";
import { SelectorFecha } from "./SelectorFecha";

export const dynamic = "force-dynamic";

const MEDIOS: { clave: Medio; etiqueta: string }[] = [
  { clave: "efectivo", etiqueta: "Efectivo" },
  { clave: "transferencia", etiqueta: "Transferencia" },
  { clave: "mercado_pago", etiqueta: "Mercado Pago" },
  { clave: "tarjeta", etiqueta: "Tarjeta" },
];

function hoyEnArgentina(ahora: Date = new Date()): string {
  const ar = new Date(ahora.getTime() - 3 * 60 * 60 * 1000);
  const anio = ar.getUTCFullYear();
  const mes = String(ar.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(ar.getUTCDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function formatearPesos(monto: number): string {
  return `$${monto.toLocaleString("es-AR")}`;
}

export default async function CajaPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string | string[] }>;
}) {
  const lavaderoId = await requireLavaderoId();
  const params = await searchParams;
  const hoy = hoyEnArgentina();
  const fechaParam = Array.isArray(params.fecha) ? params.fecha[0] : params.fecha;
  const fecha = fechaParam?.trim() ? fechaParam.trim() : hoy;

  const db = getDb();
  let caja: Caja | null = null;
  let errorMensaje: string | null = null;

  try {
    caja = await cajaDelDia(db, lavaderoId, fecha);
  } catch (err) {
    if (err instanceof ErrorDominio) {
      errorMensaje = err.message;
    } else {
      throw err;
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">Caja del día</h1>
        <p className="text-sm text-neutral-500">
          {fecha === hoy ? `Hoy (${fecha})` : `Resumen del ${fecha}`}
        </p>
      </header>

      <SelectorFecha key={fecha} fecha={fecha} hoy={hoy} />

      {errorMensaje ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorMensaje}
        </div>
      ) : caja ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-neutral-200 bg-white p-4">
              <p className="text-xs font-medium text-neutral-500">Cobrado</p>
              <p className="mt-1 text-2xl font-semibold text-neutral-900">
                {formatearPesos(caja.cobrado)}
              </p>
            </div>

            <div className="rounded-lg border border-neutral-200 bg-white p-4">
              <p className="text-xs font-medium text-neutral-500">Por cobrar</p>
              <p className="mt-1 text-2xl font-semibold text-neutral-900">
                {formatearPesos(caja.porCobrar)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Saldo pendiente total
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white">
            <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
              Cobrado por medio de pago
            </h2>
            <dl className="divide-y divide-neutral-200">
              {MEDIOS.map(({ clave, etiqueta }) => (
                <div
                  key={clave}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <dt className="text-neutral-700">{etiqueta}</dt>
                  <dd className="font-medium text-neutral-900">
                    {formatearPesos(caja.porMedio[clave])}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </>
      ) : null}
    </section>
  );
}
