import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { authFailure } from "./auth-failure";

describe("authFailure", () => {
  it("no revela si lo que falló fue el correo o la contraseña", () => {
    const error = new AuthApiError("Invalid", 400, "invalid_credentials");

    expect(authFailure(error)).toEqual({
      ok: false,
      message: "El correo o la contraseña no son correctos.",
    });
  });

  it("señala el campo cuando el correo ya está registrado", () => {
    const error = new AuthApiError("Exists", 422, "user_already_exists");

    expect(authFailure(error).fieldErrors).toEqual({
      email: "Ya existe una cuenta con este correo.",
    });
  });

  it("distingue los problemas de conexión", () => {
    const error = new AuthRetryableFetchError("fetch failed", 0);

    expect(authFailure(error).message).toMatch(/no responde/);
  });

  it("no muestra el texto original de un error desconocido", () => {
    const error = new AuthApiError("internal detail", 500, "unexpected_failure");

    expect(authFailure(error)).toEqual({ ok: false, message: undefined });
  });
});
