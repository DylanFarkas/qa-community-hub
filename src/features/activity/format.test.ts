import { describe, expect, it } from "vitest";
import { formatAverageTime, formatShare } from "./format";

/** Intl separa el signo con un espacio que no se corta. */
function plain(text: string) {
  return text.replace(/\s/g, " ");
}

describe("formatShare", () => {
  it.each([
    [2, 3, "67%"],
    [0, 3, "0%"],
    [3, 3, "100%"],
    [1, 1000, "<1%"],
    [999, 1000, "99%"],
    [0, 0, "Sin datos"],
  ])("%i de %i", (part, total, expected) => {
    expect(plain(formatShare(part, total))).toBe(expected);
  });
});

describe("formatAverageTime", () => {
  it.each([
    [null, "Sin datos"],
    [0, "Menos de 1 minuto"],
    [60, "1 minuto"],
    [1_230, "21 minutos"],
    [3_600, "1 hora"],
    [9_000, "2,5 horas"],
    [129_600, "1,5 días"],
  ])("%s segundos", (seconds, expected) => {
    expect(plain(formatAverageTime(seconds))).toBe(expected);
  });
});
