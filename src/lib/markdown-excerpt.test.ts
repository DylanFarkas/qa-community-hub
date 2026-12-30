import { expect, it } from "vitest";
import { markdownExcerpt } from "./markdown-excerpt";

it("deja el texto en una línea, sin los signos de Markdown", () => {
  const { text, code } = markdownExcerpt(
    "## Contexto\n\nEl **código** llega por\nSMS, dice @ana.perez.\n\n- Vence en `60` segundos\n- Ver [la guía](https://example.com)\n\n> ~~Nada~~ más",
  );
  expect(text).toBe(
    "Contexto · El código llega por SMS, dice @ana.perez. Vence en 60 segundos · Ver la guía · Nada más",
  );
  expect(code).toBeNull();
});

it("separa las primeras líneas del primer bloque de código", () => {
  expect(
    markdownExcerpt(
      "Falla aquí:\n\n```ts\n\nuno();\n  dos();\ntres();\ncuatro();\n```\n\nAyuda.\n\n```\notro\n```",
    ),
  ).toEqual({ text: "Falla aquí: Ayuda.", code: "uno();\n  dos();\ntres();" });
  expect(markdownExcerpt("Vacío\n\n```\n\n```").code).toBeNull();
});

it("corta lo largo sin partir un carácter", () => {
  const { text } = markdownExcerpt("🙂".repeat(700));
  expect(text).toBe(`${"🙂".repeat(300)}…`);
  const { code } = markdownExcerpt("```\n" + "x".repeat(5000));
  expect(code).toBe(`${"x".repeat(120)}…`);
});

it("muestra tal cual un texto demasiado complejo", () => {
  const { text, code } = markdownExcerpt("- ".repeat(9999));
  expect(text).toMatch(/^- - - .*…$/);
  expect(code).toBeNull();
});
