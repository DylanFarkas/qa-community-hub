import { describe, expect, it } from "vitest";
import {
  countFilters,
  dateRange,
  filterParams,
  parseFilters,
} from "./filters";
import { feedPath } from "./paths";

const NONE = {
  q: null,
  kind: null,
  status: null,
  category: null,
  author: null,
  from: null,
  to: null,
};

describe("filtros del muro", () => {
  it("se conservan al pasar por la dirección", () => {
    const filters = {
      q: "ci/cd & c#",
      kind: "question",
      status: "solved",
      category: 3,
      author: "ana.perez",
      from: "2026-01-01",
      to: "2026-12-31",
    } as const;
    const url = new URL(
      feedPath("2026-12-29T00:00:00Z_1", filterParams(filters)),
      "http://localhost",
    );

    expect(parseFilters(Object.fromEntries(url.searchParams))).toEqual(filters);
    expect(url.searchParams.get("cursor")).toBe("2026-12-29T00:00:00Z_1");
    expect(countFilters(filters)).toBe(6);
  });

  it("ignora solo los que no son válidos", () => {
    expect(parseFilters({})).toEqual(NONE);
    expect(
      parseFilters({
        q: "  ",
        kind: "otro",
        status: ["solved", "pending"],
        category: "1;drop",
        author: "Ana,id.gt.0",
        from: "2026-02-31",
        to: "2026-12-31",
      }),
    ).toEqual({ ...NONE, to: "2026-12-31" });
    expect(countFilters({ ...NONE, q: "api" })).toBe(0);
  });

  it("incluye completo el último día, en hora de Colombia", () => {
    expect(dateRange({ from: "2026-12-31", to: "2026-12-31" })).toEqual({
      since: "2026-12-31T05:00:00.000Z",
      until: "2027-01-01T05:00:00.000Z",
    });
    expect(dateRange({ from: null, to: null })).toEqual({
      since: null,
      until: null,
    });
  });
});
