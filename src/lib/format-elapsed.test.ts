import { expect, it } from "vitest";
import { formatElapsed } from "./format-elapsed";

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
