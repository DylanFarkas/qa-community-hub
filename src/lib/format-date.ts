// Zona fija: el servidor y el navegador deben escribir la misma fecha.
const longDate = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "long",
  timeZone: "America/Bogota",
});

/** "29 de diciembre de 2026" */
export function formatDate(value: string): string {
  return longDate.format(new Date(value));
}
