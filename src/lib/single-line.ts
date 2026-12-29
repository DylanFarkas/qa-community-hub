/** Deja el texto en una sola línea, sin caracteres invisibles. */
export function singleLine(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .trim();
}
