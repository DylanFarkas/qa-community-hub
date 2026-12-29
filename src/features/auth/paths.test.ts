import { describe, expect, it } from "vitest";
import { redirectForSession, returnPathFrom, signInPathFor } from "./paths";

describe("redirectForSession", () => {
  const at = (pathname: string, search = "") => ({ pathname, search });

  it("pide ingresar en todo lo que no sea ingreso o registro", () => {
    expect(redirectForSession(at("/"), false)).toBe("/sign-in");
    expect(redirectForSession(at("/admin", "?a=1"), false)).toBe(
      "/sign-in?next=%2Fadmin%3Fa%3D1",
    );
    expect(redirectForSession(at("/sign-ups"), false)).toMatch(/^\/sign-in/);
    expect(redirectForSession(at("/sign-in"), false)).toBeNull();
    expect(redirectForSession(at("/sign-up"), false)).toBeNull();
  });

  it("lleva al inicio a quien ya ingresó", () => {
    expect(redirectForSession(at("/sign-in"), true)).toBe("/");
    expect(redirectForSession(at("/sign-up"), true)).toBe("/");
    expect(redirectForSession(at("/admin"), true)).toBeNull();
  });
});

describe("volver a la página solicitada", () => {
  it("conserva la ruta y sus parámetros", () => {
    const signIn = signInPathFor("/posts/12?sort=oldest&tag=a b");
    const search = signIn.slice(signIn.indexOf("?"));

    expect(returnPathFrom(search)).toBe(
      "/posts/12?sort=oldest&tag=a%20b",
    );
  });

  it("no agrega parámetros cuando se pidió el inicio", () => {
    expect(signInPathFor("/")).toBe("/sign-in");
    expect(returnPathFrom("")).toBe("/");
  });

  it.each([
    "https://malicioso.example",
    "//malicioso.example",
    "/\\malicioso.example",
    "/\t/malicioso.example",
    "/.//malicioso.example",
    "javascript:alert(1)",
    "malicioso",
    "/sign-in",
  ])("ignora %j", (requested) => {
    const search = `?${new URLSearchParams({ next: requested })}`;

    expect(returnPathFrom(search)).toBe("/");
  });
});
