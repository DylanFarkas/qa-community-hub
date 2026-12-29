import { expect, it } from "vitest";
import { profileSchema } from "./schemas";

it("limpia el cargo y permite dejarlo vacío", () => {
  const parse = (jobTitle: string) => profileSchema.safeParse({ jobTitle });

  expect(parse("  Analista \n QA\u202E ").data?.jobTitle).toBe("Analista QA");
  expect(parse("   ").data?.jobTitle).toBe("");
  expect(parse("a").error?.issues[0].message).toMatch(/al menos 2/);
  expect(parse("a".repeat(81)).error?.issues[0].message).toMatch(/80/);
});
