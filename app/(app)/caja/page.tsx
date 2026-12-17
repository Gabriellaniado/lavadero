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
        <h1 className="text-2xl font-bold tracking-tight text-tinta">
          Caja del día
        </h1>
        {etiquetaFecha ? (
          <p className="text-base text-tinta/75">{etiquetaFecha}</p>
        ) : null}
      </header>

      <SelectorFecha key={fecha} fecha={fecha} hoy={hoy} />

      {errorMensaje ? (
        <div
          role="alert"
          className="rounded-tarjeta border border-deuda/25 bg-deuda/10 p-4 text-base font-medium text-deuda"
        >
          {errorMensaje}
        </div>
      ) : caja ? (
        <>
          <section aria-label="Resumen del día" className="space-y-4">
            <div className="rounded-tarjeta bg-superficie p-5 shadow-tarjeta">
              <p className="text-sm font-semibold text-secundario">Cobrado</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-tinta">
                {formatearPesos(caja.cobrado)}
              </p>
            </div>

            <div className="overflow-hidden rounded-tarjeta bg-superficie shadow-tarjeta">
              <h2 className="border-b border-tinta/10 px-5 py-3.5 text-base font-bold text-tinta">
                Cobrado por medio de pago
              </h2>
              <dl className="divide-y divide-tinta/10">
                {FILAS_CAJA.map(({ etiqueta, monto }) => (
                  <div
                    key={etiqueta}
                    className="flex items-center justify-between px-5 py-3.5 text-base"
                  >
                    <dt className="text-secundario">{etiqueta}</dt>
                    <dd className="font-bold tabular-nums text-tinta">
                      {formatearPesos(monto(caja.porMedio))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="rounded-tarjeta border border-deuda/20 bg-superficie p-5 shadow-tarjeta">
            <h2 className="text-sm font-bold text-deuda">
              Te deben en total
            </h2>
            <p className="mt-1 text-2xl font-bold tabular-nums text-deuda">
              {formatearPesos(caja.porCobrar)}
            </p>
            <p className="mt-1 text-xs text-secundario">
              Suma de todos los pedidos con saldo pendiente
            </p>
          </section>
        </>
      ) : null}
    </div>
  );
}
