import { describe, expect, it } from "vitest";
import { formatCursor, parseCursor } from "./cursor";

describe("cursor del muro", () => {
  it("conserva los microsegundos al pasar por la URL", () => {
    const cursor = formatCursor({
      createdAt: "2026-12-29T12:14:26.664763+00:00",
      id: 45,
    });

    expect(cursor).toBe("2026-12-29T12:14:26.664763Z_45");
    expect(
      parseCursor(new URLSearchParams(`before=${cursor}`).get("before")!),
    ).toEqual({ createdAt: "2026-12-29T12:14:26.664763Z", id: 45 });
  });

  it.each([
    undefined,
    "",
    "45",
    "ayer_45",
    "2026-02-31T00:00:00Z_45",
    "0000-01-01T00:00:00Z_45",
    "2026-12-29T12:14:26Z_0",
    "2026-12-29T12:14:26Z_45_1",
    "2026-12-29T12:14:26Z,id.gt.0_45",
    ["2026-12-29T12:14:26Z_45", "2026-12-29T12:14:26Z_46"],
  ])("descarta %j", (value) => {
    expect(parseCursor(value)).toBeNull();
  });
});
