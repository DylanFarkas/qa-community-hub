// Zona fija: el servidor y el navegador deben escribir la misma fecha.
const longDate = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeZone: "America/Bogota",
});

const dateAndTime = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

/** "29 de diciembre de 2026" */
export function formatDate(value: string): string {
  return longDate.format(new Date(value));
}

/** "29/12/2026, 7:14 a. m." */
export function formatDateTime(value: string): string {
  return dateAndTime.format(new Date(value));
}

const shortDate = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Bogota",
});

/** "29 dic", o con el año: "29 dic 2026". */
export function formatShortDate(
  value: string,
  { withYear = false } = {},
): string {
  return shortDate
    .formatToParts(new Date(value))
    .filter(
      ({ type }) => type !== "literal" && (withYear || type !== "year"),
    )
    .map(({ value }) => value.replace(".", ""))
    .join(" ");
}
