import { describe, expect, it } from "vitest";
import {
  axisTicks,
  describeAnswers,
  formatAverageTime,
  formatShare,
} from "./format";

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

describe("describeAnswers", () => {
  it.each([
    [0, 0, null, "Todavía no hay preguntas"],
    [1, 1, null, "La única pregunta todavía no tiene respuesta"],
    [3, 3, null, "Ninguna de las 3 preguntas tiene respuesta todavía"],
    [1, 0, 60, "La única pregunta ya tiene respuesta. La primera llega en 1 minuto, en promedio"],
    [3, 2, null, "1 de 3 preguntas ya tiene respuesta"],
    [40, 3, 15_120, "37 de 40 preguntas ya tienen respuesta. La primera llega en 4,2 horas, en promedio"],
    [2, 0, 5, "2 de 2 preguntas ya tienen respuesta. La primera llega en menos de 1 minuto, en promedio"],
  ])("%i preguntas, %i pendientes", (questions, pending, seconds, text) => {
    expect(plain(describeAnswers(questions, pending, seconds))).toBe(text);
  });
});

describe("axisTicks", () => {
  it.each([
    [1, [0, 1, 2, 3, 4]],
    [5, [0, 1, 2, 3, 4, 5]],
    [6, [0, 2, 4, 6]],
    [12, [0, 5, 10, 15]],
    [60, [0, 20, 40, 60]],
  ])("hasta %i", (max, ticks) => {
    expect(axisTicks(max)).toEqual(ticks);
  });
});
