import { getDb } from "@/db/client";
import { type Caja, cajaDelDia } from "@/lib/caja";
import { ErrorDominio } from "@/lib/errors";
import { requireLavaderoId } from "@/lib/session";
import { SelectorFecha } from "./SelectorFecha";

export const dynamic = "force-dynamic";

const FILAS_CAJA: {
  etiqueta: string;
  monto: (porMedio: Caja["porMedio"]) => number;
}[] = [
  { etiqueta: "Efectivo", monto: (m) => m.efectivo },
  {
    etiqueta: "Transferencia / Mercado Pago",
    monto: (m) => m.transferencia + m.mercado_pago,
  },
  { etiqueta: "Tarjeta", monto: (m) => m.tarjeta },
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
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Caja del día
        </h1>
        <p className="text-base text-neutral-600">
          {fecha === hoy ? `Hoy (${fecha})` : `Resumen del ${fecha}`}
        </p>
      </header>

      <SelectorFecha key={fecha} fecha={fecha} hoy={hoy} />

      {errorMensaje ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-base text-red-700"
        >
          {errorMensaje}
        </div>
      ) : caja ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
              <p className="text-sm font-medium text-neutral-600">Cobrado</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-900">
                {formatearPesos(caja.cobrado)}
              </p>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
              <p className="text-sm font-medium text-neutral-600">
                Falta cobrar
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-900">
                {formatearPesos(caja.porCobrar)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Saldo pendiente total
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <h2 className="border-b border-neutral-200 px-4 py-3.5 text-base font-semibold text-neutral-900">
              Cobrado por medio de pago
            </h2>
            <dl className="divide-y divide-neutral-200">
              {FILAS_CAJA.map(({ etiqueta, monto }) => (
                <div
                  key={etiqueta}
                  className="flex items-center justify-between px-4 py-3.5 text-base"
                >
                  <dt className="text-neutral-700">{etiqueta}</dt>
                  <dd className="font-semibold tabular-nums text-neutral-900">
                    {formatearPesos(monto(caja.porMedio))}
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
