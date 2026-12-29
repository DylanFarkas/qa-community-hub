import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/markdown";

const MEMBERS = ["ana", "ana.perez", "beto", "beto2", "playwright"];

function show(text: string) {
  return render(
    <Markdown
      text={text}
      idPrefix="p1"
      mentionPath={(username) =>
        MEMBERS.includes(username) ? `/members/${username}` : null
      }
    />,
  ).container;
}

function mentions(text: string): string[] {
  return [...show(text).querySelectorAll('a[href^="/members/"]')].map((link) =>
    (link.getAttribute("href") ?? "").replace("/members/", ""),
  );
}

describe("menciones", () => {
  // Los mismos casos están en supabase/tests/011_mentions.sql.
  it.each([
    ["Hola @ana.perez", ["ana.perez"]],
    ["@ana.perez, ¿lo viste?", ["ana.perez"]],
    ["Gracias, @ana.perez.", ["ana.perez"]],
    ["Espera, @ana.perez...", ["ana.perez"]],
    ["(@ana.perez) y ¿@beto?", ["ana.perez", "beto"]],
    ["**@ana.perez** y _@beto_", ["ana.perez", "beto"]],
    ["@Ana.Perez", ["ana.perez"]],
    ["uno @ana.perez\ndos @beto", ["ana.perez", "beto"]],
    ["@ana.perez/@beto", ["ana.perez"]],
    ["@beto2 y @beto", ["beto2", "beto"]],
    ["ana.perez@banco.example", []],
    ["ana@beto.example y x+@beto", []],
    ["@ana.pérez", []],
    ["@ana_perez @ana-perez @@ana", []],
    ["npm i @playwright/test", []],
    ["https://medium.example/@beto y https://x.example/?u=@beto", []],
    ["Usa `@beto` y ``@ana.perez``", []],
    ["```java\n@beto\n```\n@ana.perez", ["ana.perez"]],
    ["~~~\n@beto\n```\n@beto\n~~~\n@ana.perez", ["ana.perez"]],
    ["````\n```\n@beto\n````\n@ana.perez", ["ana.perez"]],
    ["- ```\n  @beto\n  ```\n- @ana.perez", ["ana.perez"]],
    ["> ```\n> @beto\n> ```\n> @ana.perez", ["ana.perez"]],
    ["```\n@beto", []],
    ["```@beto``` y @ana.perez", ["ana.perez"]],
  ])("%j", (text, expected) => {
    expect(mentions(text)).toEqual(expected);
  });

  it("conserva el texto alrededor y lo que se escribió", () => {
    const container = show("Hola, @Ana.Perez. ¿Lo viste?");

    expect(container).toHaveTextContent("Hola, @Ana.Perez. ¿Lo viste?");
    expect(container.querySelector("a")).toHaveTextContent(/^@Ana\.Perez$/);
  });

  it("no enlaza a quien no existe, como una anotación de Java", () => {
    expect(show("Usa @Test aquí").querySelector("a")).toBeNull();
  });

  it("no mete un enlace dentro de otro", () => {
    const container = show("[ver a @beto](https://example.com)");

    expect(container.querySelectorAll("a")).toHaveLength(1);
  });

  it("no demora con un texto lleno de arrobas", () => {
    const start = performance.now();
    show("@beto ".repeat(3_300));
    show("@a.".repeat(6_600));
    show("@".repeat(20_000));

    expect(performance.now() - start).toBeLessThan(3_000);
  });
});
