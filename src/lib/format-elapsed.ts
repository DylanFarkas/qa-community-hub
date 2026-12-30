import { formatDate } from "@/lib/format-date";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function unitFormat(unit: "minute" | "hour" | "day") {
  return new Intl.NumberFormat("es-CO", {
    style: "unit",
    unit,
    unitDisplay: "long",
  });
}

const UNITS = [
  { size: DAY, format: unitFormat("day") },
  { size: HOUR, format: unitFormat("hour") },
  { size: MINUTE, format: unitFormat("minute") },
];

/** Tiempo completo transcurrido: "3 días", "1 hora", "menos de un minuto". */
export function formatElapsed(since: string, now: Date): string {
  const elapsed = now.getTime() - new Date(since).getTime();
  for (const { size, format } of UNITS) {
    if (elapsed >= size) return format.format(Math.floor(elapsed / size));
  }
  return "menos de un minuto";
}

/** "hace un momento", "hace 2 horas"; desde una semana, la fecha. */
export function formatWhen(date: string, now: Date): string {
  const elapsed = now.getTime() - new Date(date).getTime();
  if (elapsed < MINUTE) return "hace un momento";
  if (elapsed < 7 * DAY) return `hace ${formatElapsed(date, now)}`;
  return formatDate(date);
}
