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

/** Lo esencial de la actividad, en una o dos frases. */
export function describeAnswers(
  questions: number,
  pending: number,
  firstAnswerSeconds: number | null,
): string {
  const answered = questions - pending;
  if (questions === 0) return "Todavía no hay preguntas";
  if (answered === 0) {
    return questions === 1
      ? "La única pregunta todavía no tiene respuesta"
      : `Ninguna de las ${questions} preguntas tiene respuesta todavía`;
  }
  const share =
    questions === 1
      ? "La única pregunta ya tiene respuesta"
      : `${answered} de ${questions} preguntas ya ${answered === 1 ? "tiene" : "tienen"} respuesta`;
  if (firstAnswerSeconds === null) return share;
  const time = formatAverageTime(firstAnswerSeconds).toLowerCase();
  return `${share}. La primera llega en ${time}, en promedio`;
}

/** Marcas del eje: números redondos, desde 0 hasta cubrir el máximo. */
export function axisTicks(max: number): number[] {
  let step = 1;
  for (let power = 1; max / step > 5; power *= 10) {
    step = [2, 5, 10].map((n) => n * power).find((n) => max / n <= 5) ?? step;
  }
  // Con pocos datos, una sola pregunta no debe llenar toda la altura.
  const count = Math.max(Math.ceil(max / step), step === 1 ? 4 : 1);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}
