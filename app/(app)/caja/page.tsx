import { getDb } from "@/db/client";
import { type Caja, cajaDelDia } from "@/lib/caja";
import { ErrorDominio } from "@/lib/errors";
import { formatearFechaCaja, hoyEnArgentina } from "@/lib/fechas";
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

  const etiquetaFecha = formatearFechaCaja(fecha, hoy);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Caja del día
        </h1>
        {etiquetaFecha ? (
          <p className="text-base text-neutral-600">{etiquetaFecha}</p>
        ) : null}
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
          <section aria-label="Resumen del día" className="space-y-4">
            <div className="rounded-2xl border border-neutral-200 bg-white p-4">
              <p className="text-sm font-medium text-neutral-600">Cobrado</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-neutral-900">
                {formatearPesos(caja.cobrado)}
              </p>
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
          </section>

          <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <h2 className="text-sm font-semibold text-amber-900">
              Te deben en total
            </h2>
            <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-900">
              {formatearPesos(caja.porCobrar)}
            </p>
            <p className="mt-1 text-xs text-neutral-600">
              Suma de todos los pedidos con saldo pendiente
            </p>
          </section>
        </>
      ) : null}
    </div>
  );
}
