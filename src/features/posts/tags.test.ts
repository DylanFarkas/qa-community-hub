import { expect, it } from "vitest";
import { mostUsed } from "./tags";

it("ordena las etiquetas por uso y no las repite", () => {
  const [api, ci, sql] = ["api", "ci", "sql"].map((slug) => ({ slug }));
  expect(mostUsed([api, ci, sql, ci, sql, ci])).toEqual([ci, sql, api]);
  expect(mostUsed([sql, api])).toEqual([sql, api]);
  expect(mostUsed([])).toEqual([]);
});
