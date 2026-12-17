import type { Estado } from "@/db/schema";
import { ETIQUETA_ESTADO } from "@/lib/etiquetas";

const PASOS: ReadonlyArray<{ estado: Exclude<Estado, "cancelado">; etiqueta: string }> = [
  { estado: "recibido", etiqueta: ETIQUETA_ESTADO.recibido },
  { estado: "listo", etiqueta: ETIQUETA_ESTADO.listo },
  { estado: "entregado", etiqueta: ETIQUETA_ESTADO.entregado },
];

export function PasosPedido({ estado }: { estado: Estado }) {
  if (estado === "cancelado") {
    return (
      <div className="flex items-center gap-3 rounded-tarjeta bg-superficie px-4 py-4 text-tinta shadow-suave">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-tinta/10 text-tinta"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-5 w-5"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <path d="M6 6l8 8M14 6l-8 8" />
          </svg>
        </span>
        <p className="text-base font-semibold text-tinta">
          Este pedido se canceló
        </p>
      </div>
    );
  }

  const indiceActual = PASOS.findIndex((p) => p.estado === estado);

  return (
    <ol
      aria-label="Pasos"
      className="grid grid-cols-3 rounded-tarjeta bg-superficie px-2 py-4 shadow-suave"
    >
      {PASOS.map((paso, indice) => {
        const esActual = indice === indiceActual;
        const completado = indice < indiceActual;
        const lineaIzquierdaActiva = indice <= indiceActual;
        const lineaDerechaActiva = indice < indiceActual;

        return (
          <li
            key={paso.estado}
            aria-current={esActual ? "step" : undefined}
            className="relative flex flex-col items-center gap-2 text-center"
          >
            {indice > 0 ? (
              <span
                aria-hidden="true"
                className={`absolute top-4 right-1/2 left-0 h-1 -translate-y-1/2 ${
                  lineaIzquierdaActiva ? "bg-accion" : "bg-burbuja-claro"
                }`}
              />
            ) : null}
            {indice < PASOS.length - 1 ? (
              <span
                aria-hidden="true"
                className={`absolute top-4 right-0 left-1/2 h-1 -translate-y-1/2 ${
                  lineaDerechaActiva ? "bg-accion" : "bg-burbuja-claro"
                }`}
              />
            ) : null}

            <span
              aria-hidden="true"
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors duration-200 ${
                completado
                  ? "bg-accion text-white"
                  : esActual
                    ? "bg-accion text-white ring-4 ring-burbuja-claro"
                    : "border-2 border-burbuja-oscuro bg-superficie text-secundario"
              }`}
            >
              {completado ? (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
                </svg>
              ) : esActual ? (
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-burbuja-oscuro" />
              )}
            </span>

            <span
              className={`text-sm leading-tight ${
                esActual
                  ? "font-bold text-tinta"
                  : completado
                    ? "font-semibold text-numero"
                    : "font-medium text-secundario"
              }`}
            >
              {paso.etiqueta}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
