const percent = new Intl.NumberFormat("es-CO", {
  style: "percent",
  maximumFractionDigits: 0,
});

const NO_DATA = "Sin datos";

/** "67 %". Sin total no hay porcentaje que dar. */
export function formatShare(part: number, total: number): string {
  if (total === 0) return NO_DATA;
  // Ni 0 % ni 100 % si no es exacto: diría que no hay ninguno o que están todos.
  const share = part / total;
  if (share > 0 && share < 0.01) return `<${percent.format(0.01)}`;
  if (share > 0.99 && share < 1) return percent.format(0.99);
  return percent.format(share);
}

const UNITS = (
  [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ] as const
).map(([unit, seconds]) => ({
  seconds,
  format: new Intl.NumberFormat("es-CO", {
    style: "unit",
    unit,
    unitDisplay: "long",
    maximumFractionDigits: unit === "minute" ? 0 : 1,
  }),
}));

/** Promedio de un tiempo: "1,5 días", "3 horas", "20 minutos". */
export function formatAverageTime(seconds: number | null): string {
  if (seconds === null) return NO_DATA;
  const unit = UNITS.find((unit) => seconds >= unit.seconds);
  return unit ? unit.format.format(seconds / unit.seconds) : "Menos de 1 minuto";
}
