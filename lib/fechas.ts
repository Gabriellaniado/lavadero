const ZONA_AR = "America/Argentina/Buenos_Aires";
const MS_POR_DIA = 24 * 60 * 60 * 1000;
const FECHA_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const formatoPartesAr = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONA_AR,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DIAS_SEMANA = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

function partesFechaArgentina(fecha: Date): {
  anio: number;
  mes: number;
  dia: number;
} {
  let anio = 0;
  let mes = 0;
  let dia = 0;
  for (const parte of formatoPartesAr.formatToParts(fecha)) {
    if (parte.type === "year") anio = Number(parte.value);
    else if (parte.type === "month") mes = Number(parte.value);
    else if (parte.type === "day") dia = Number(parte.value);
  }
  return { anio, mes, dia };
}

function diaUtcEnArgentina(fecha: Date): number {
  const { anio, mes, dia } = partesFechaArgentina(fecha);
  return Date.UTC(anio, mes - 1, dia);
}

export function haceCuanto(fecha: Date, ahora: Date = new Date()): string {
  const dias = Math.round(
    (diaUtcEnArgentina(ahora) - diaUtcEnArgentina(fecha)) / MS_POR_DIA,
  );
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  return `hace ${dias} días`;
}

export function hoyEnArgentina(ahora: Date = new Date()): string {
  const { anio, mes, dia } = partesFechaArgentina(ahora);
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function formatearFechaCaja(
  fechaIso: string,
  hoyIso: string,
): string | null {
  const match = FECHA_ISO_RE.exec(fechaIso);
  if (!match) return null;

  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fechaUtc.getUTCFullYear() !== anio ||
    fechaUtc.getUTCMonth() !== mes - 1 ||
    fechaUtc.getUTCDate() !== dia
  ) {
    return null;
  }

  const texto = `${DIAS_SEMANA[fechaUtc.getUTCDay()]} ${dia} de ${MESES[mes - 1]}`;
  return fechaIso === hoyIso ? `Hoy, ${texto}` : texto;
}
