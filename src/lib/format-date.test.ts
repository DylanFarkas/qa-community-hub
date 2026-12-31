import { expect, it } from "vitest";
import { formatDate, formatShortDate } from "./format-date";

it("usa la fecha de Colombia, no la del servidor", () => {
  expect(formatDate("2026-12-30T04:59:00+00:00")).toBe(
    "29 de diciembre de 2026",
  );
});

it("abrevia la fecha, con el año solo si se pide", () => {
  const date = "2026-12-30T04:59:00+00:00";
  expect(formatShortDate(date)).toBe("29 dic");
  expect(formatShortDate(date, { withYear: true })).toBe("29 dic 2026");
});
