import { expect, it } from "vitest";
import { formatDate } from "./format-date";

it("usa la fecha de Colombia, no la del servidor", () => {
  expect(formatDate("2026-12-30T04:59:00+00:00")).toBe(
    "29 de diciembre de 2026",
  );
});
