import { describe, expect, it } from "vitest";
import { parsePostId } from "./paths";
import { createPostSchema } from "./schemas";
import { parseTags } from "./tags";

const valid = {
  kind: "question",
  title: "¿Cómo automatizo esto?",
  body: "Contenido",
  categoryId: "3",
  tags: "",
};

function errorFor(changes: Partial<typeof valid>) {
  const result = createPostSchema.safeParse({ ...valid, ...changes });
  return result.error?.issues[0]?.message;
}

describe("publicación", () => {
  it("limpia el título y los saltos de línea", () => {
    const result = createPostSchema.parse({
      ...valid,
      title: "  ¿Cómo   automatizo\nesto? ",
      body: "    código\r\notra línea\r\n\r\n",
    });

    expect(result.title).toBe("¿Cómo automatizo esto?");
    // Conserva la sangría del principio, que en Markdown significa código.
    expect(result.body).toBe("    código\notra línea");
  });

  it("explica qué falta", () => {
    expect(errorFor({})).toBeUndefined();
    expect(errorFor({ title: " a b " })).toMatch(/al menos 5/);
    expect(errorFor({ title: "¿¿??!!" })).toMatch(/al menos 5/);
    expect(errorFor({ title: "a".repeat(151) })).toMatch(/150/);
    expect(errorFor({ body: " \n " })).toBe("Escribe el contenido.");
    expect(errorFor({ body: "a".repeat(20_001) })).toMatch(/20\.000/);
    expect(errorFor({ categoryId: "" })).toBe("Elige una categoría.");
    expect(errorFor({ kind: "otro" })).toBe("Elige qué quieres publicar.");
  });

  it("revisa las etiquetas", () => {
    expect(errorFor({ tags: "a, b, c, d, e" })).toBeUndefined();
    expect(errorFor({ tags: "a, b, c, d, e, f" })).toMatch(/5 etiquetas/);
    expect(errorFor({ tags: "api, <b>" })).toMatch(/"<b>" no es válida/);
    expect(errorFor({ tags: "a".repeat(31) })).toMatch(/no es válida/);
  });
});

describe("parseTags", () => {
  it("acepta comas o numerales y descarta las repetidas", () => {
    expect(parseTags("#API  REST, Automatización,automatizacion, ,C#")).toEqual(
      ["api-rest", "automatización", "c#"],
    );
    expect(parseTags("#api #postman")).toEqual(["api", "postman"]);
    expect(parseTags("c++, c#, .net, ci/cd")).toEqual([
      "c++",
      "c#",
      ".net",
      "ci/cd",
    ]);
    expect(parseTags("  ")).toEqual([]);
  });
});

describe("parsePostId", () => {
  it("solo acepta números enteros positivos", () => {
    expect(parsePostId("12")).toBe(12);
    for (const value of ["0", "-1", "1.5", "1e3", "abc", "", "9".repeat(20)]) {
      expect(parsePostId(value)).toBeNull();
    }
  });
});
