import { describe, expect, it, vi } from "vitest";

vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://ejemplo.supabase.co");
vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_ejemplo");

const { parsePublicEnv, publicEnv } = await import("@/lib/env");

describe("parsePublicEnv", () => {
  it("acepta una configuración completa", () => {
    expect(publicEnv.NEXT_PUBLIC_SUPABASE_URL).toBe(
      "https://ejemplo.supabase.co",
    );
  });

  it("explica qué falta", () => {
    expect(() => parsePublicEnv({})).toThrow(/Falta la URL[^]*Falta la clave/);
  });

  it("rechaza una clave secreta en una variable pública", () => {
    expect(() =>
      parsePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://ejemplo.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_ejemplo",
      }),
    ).toThrow(/clave publicable/);
  });
});
