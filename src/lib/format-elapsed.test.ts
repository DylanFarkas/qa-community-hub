import { expect, it } from "vitest";
import { formatElapsed, formatWhen } from "./format-elapsed";

const now = new Date("2026-12-29T12:00:00Z");

it.each([
  ["2026-12-29T12:00:05Z", "menos de un minuto"], // Relojes desajustados.
  ["2026-12-29T11:59:01Z", "menos de un minuto"],
  ["2026-12-29T11:59:00Z", "1 minuto"],
  ["2026-12-29T11:00:01Z", "59 minutos"],
  ["2026-12-29T11:00:00Z", "1 hora"],
  ["2026-12-28T12:00:01Z", "23 horas"],
  ["2026-12-28T12:00:00Z", "1 día"],
  ["2026-11-14T12:00:00.123456+00:00", "44 días"],
])("desde %s: %s", (since, expected) => {
  expect(formatElapsed(since, now)).toBe(expected);
});

it("dice hace cuánto fue lo reciente y la fecha de lo demás", () => {
  expect(formatWhen("2026-12-29T11:59:01Z", now)).toBe("hace un momento");
  expect(formatWhen("2026-12-29T10:00:00Z", now)).toBe("hace 2 horas");
  expect(formatWhen("2026-12-22T12:00:01Z", now)).toBe("hace 6 días");
  expect(formatWhen("2026-12-22T12:00:00Z", now)).toBe(
    "22 de diciembre de 2026",
  );
});
