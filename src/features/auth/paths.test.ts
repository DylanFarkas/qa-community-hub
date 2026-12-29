import { describe, expect, it } from "vitest";
import { redirectForSession, returnPathFrom, signInPathFor } from "./paths";

describe("redirectForSession", () => {
  const at = (pathname: string, search = "") => ({ pathname, search });

  it("pide ingresar en todo lo que no sea ingreso o registro", () => {
    expect(redirectForSession(at("/"), false)).toBe("/ingresar");
    expect(redirectForSession(at("/admin", "?a=1"), false)).toBe(
      "/ingresar?volver=%2Fadmin%3Fa%3D1",
    );
    expect(redirectForSession(at("/registros"), false)).toMatch(/^\/ingresar/);
    expect(redirectForSession(at("/ingresar"), false)).toBeNull();
    expect(redirectForSession(at("/registro"), false)).toBeNull();
  });

  it("lleva al inicio a quien ya ingresó", () => {
    expect(redirectForSession(at("/ingresar"), true)).toBe("/");
    expect(redirectForSession(at("/registro"), true)).toBe("/");
    expect(redirectForSession(at("/admin"), true)).toBeNull();
  });
});

describe("volver a la página solicitada", () => {
  it("conserva la ruta y sus parámetros", () => {
    const signIn = signInPathFor("/preguntas/12?orden=antiguas&etiqueta=a b");
    const search = signIn.slice(signIn.indexOf("?"));

    expect(returnPathFrom(search)).toBe(
      "/preguntas/12?orden=antiguas&etiqueta=a%20b",
    );
  });

  it("no agrega parámetros cuando se pidió el inicio", () => {
    expect(signInPathFor("/")).toBe("/ingresar");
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
    "/ingresar",
  ])("ignora %j", (requested) => {
    const search = `?${new URLSearchParams({ volver: requested })}`;

    expect(returnPathFrom(search)).toBe("/");
  });
});
