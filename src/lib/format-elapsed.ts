import { formatDate, formatShortDate } from "@/lib/format-date";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function unitFormats(unit: "minute" | "hour" | "day") {
  const [long, short] = (["long", "short"] as const).map(
    (unitDisplay) =>
      new Intl.NumberFormat("es-CO", { style: "unit", unit, unitDisplay }),
  );
  return { long, short };
}

const UNITS = [
  { size: DAY, ...unitFormats("day") },
  { size: HOUR, ...unitFormats("hour") },
  { size: MINUTE, ...unitFormats("minute") },
];

/** Tiempo completo transcurrido: "3 días", "1 hora", "menos de un minuto". */
export function formatElapsed(since: string, now: Date): string {
  return inUnits(now.getTime() - new Date(since).getTime(), "long");
}

function inUnits(elapsed: number, display: "long" | "short"): string {
  const unit = UNITS.find(({ size }) => elapsed >= size);
  return unit
    ? unit[display].format(Math.floor(elapsed / unit.size))
    : "menos de un minuto";
}

/** "hace un momento", "hace 2 horas"; desde una semana, la fecha. */
export function formatWhen(date: string, now: Date): string {
  const elapsed = now.getTime() - new Date(date).getTime();
  if (elapsed < MINUTE) return "hace un momento";
  if (elapsed < 7 * DAY) return `hace ${formatElapsed(date, now)}`;
  return formatDate(date);
}

/** Para listas estrechas: "ahora", "12 min", "3 h", "2 días", "29 dic". */
export function formatWhenShort(date: string, now: Date): string {
  const elapsed = now.getTime() - new Date(date).getTime();
  if (elapsed < MINUTE) return "ahora";
  return elapsed < 7 * DAY ? inUnits(elapsed, "short") : formatShortDate(date);
}
