import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "./markdown";

function show(text: string) {
  return render(<Markdown text={text} idPrefix="p1" />).container;
}

describe("Markdown", () => {
  it("da formato y baja los títulos un nivel", () => {
    const container = show("# Título\n\nUsa **Postman**\ny `curl`.");

    expect(
      screen.getByRole("heading", { level: 2, name: "Título" }),
    ).toBeInTheDocument();
    expect(container.querySelector("strong")).toHaveTextContent("Postman");
    expect(container.querySelector("br")).toBeInTheDocument();
  });

  it("muestra el HTML como texto", () => {
    const container = show(
      'Hola <img src=x onerror=alert(1)> <b>negrita</b>\n\n<script>alert("x")</script>\n\n<iframe src="https://malicioso.example"></iframe>',
    );

    expect(container.querySelector("img, script, iframe, b")).toBeNull();
    expect(container).toHaveTextContent('<script>alert("x")</script>');
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "&#106;avascript:alert(1)",
    "java&#10;script:alert(1)",
    "vbscript:x",
    "data:text/html,<script>alert(1)</script>",
  ])("no enlaza a %j", (url) => {
    const container = show(`[enlace](<${url}>) y [otro][r]\n\n[r]: <${url}>`);

    for (const link of container.querySelectorAll("a")) {
      expect(link.protocol).toMatch(/^https?:$/);
    }
    expect(container).toHaveTextContent("enlace");
  });

  it("abre los enlaces externos aparte y los internos en la misma página", () => {
    show("[fuera](https://example.com) [dentro](/posts/1)");

    const external = screen.getByRole("link", { name: "fuera" });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer nofollow");
    expect(screen.getByRole("link", { name: "dentro" })).not.toHaveAttribute(
      "target",
    );
  });

  it("no carga imágenes de otros sitios: las enlaza", () => {
    const container = show(
      "![captura](https://example.com/a.png) ![][r] [![logo](https://example.com/b.png)](https://example.com)\n\n[r]: https://example.com/c.png",
    );

    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("link", { name: "captura" })).toHaveAttribute(
      "href",
      "https://example.com/a.png",
    );
    expect(screen.getByRole("link", { name: "Ver imagen" })).toHaveAttribute(
      "href",
      "https://example.com/c.png",
    );
    expect(container.querySelector("a a")).toBeNull();
  });

  it("no repite los id de las notas entre publicaciones", () => {
    const text = "Dato[^1].\n\n[^1]: Fuente.";
    const { container } = render(
      <>
        <Markdown text={text} idPrefix="p1" />
        <Markdown text={text} idPrefix="p2" />
      </>,
    );

    const ids = [...container.querySelectorAll("li[id], a[id]")].map(
      ({ id }) => id,
    );
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });

  it.each([
    ["listas en una línea", "- ".repeat(9_999) + "a"],
    ["citas en una línea", ">".repeat(20_000)],
    ["asteriscos seguidos", "*".repeat(10_000) + "a" + "*".repeat(9_999)],
    ["énfasis anidado", "*a **b ".repeat(1_200) + "c** d* ".repeat(1_200)],
    ["énfasis anidado corto", "*a **b ".repeat(400) + "c** d* ".repeat(400)],
    ["imágenes anidadas", "![".repeat(5_000) + "](a)".repeat(2_500)],
    ["líneas de una letra", ">".repeat(19) + "a\n" + "b\n".repeat(9_000)],
  ])("muestra como texto simple, sin demora: %s", (_name, text) => {
    const start = performance.now();
    const container = show(text);

    expect(container.querySelector("p.whitespace-pre-wrap")).not.toBeNull();
    expect(performance.now() - start).toBeLessThan(3_000);
  });

  it("no confunde un texto técnico normal con uno hostil", () => {
    const text = [
      "- - - - - - - - - -",
      "=".repeat(200),
      "-".repeat(200),
      "| a | b |\n|---|---|\n| 1 | 2 |",
      "1. uno\n   - dos\n     - tres\n       > cita",
      "```\n" + "*".repeat(80) + "\nsnake_case_name = 1\n".repeat(200) + "```",
    ].join("\n\n");
    const container = show(text);

    expect(container.querySelector("p.whitespace-pre-wrap")).toBeNull();
    expect(container.querySelector("table")).not.toBeNull();
    expect(container.querySelector("pre")).not.toBeNull();
  });
});
