import type { Nodes } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { isTooComplex } from "@/lib/markdown-limits";

export type Excerpt = {
  /** En una sola línea y sin los signos de Markdown: "Pasos · Abrir la app". */
  text: string;
  /** Primeras líneas del primer bloque de código. */
  code: string | null;
};

/** Solo se interpreta el comienzo: un resumen no necesita más. */
const SOURCE_LENGTH = 1500;
const TEXT_LENGTH = 300;
const CODE_LINES = 3;
const CODE_LINE_LENGTH = 120;

const parser = unified().use(remarkParse).use(remarkGfm);

/** Resumen de un texto en Markdown, para mostrarlo en una lista. */
export function markdownExcerpt(markdown: string): Excerpt {
  const source = markdown.slice(0, SOURCE_LENGTH);
  if (isTooComplex(source)) return { text: toLine([source]), code: null };

  const texts: string[] = [];
  let code: string | null = null;
  // En orden de lectura: el siguiente siempre es el último de la pila.
  const pending: Nodes[] = [parser.parse(source)];
  for (let node = pending.pop(); node; node = pending.pop()) {
    if (node.type === "code") {
      code ??= firstLines(node.value);
    } else if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "tableCell" ||
      node.type === "html"
    ) {
      texts.push(toString(node));
    } else if ("children" in node) {
      pending.push(...node.children.toReversed());
    }
  }
  return { text: toLine(texts), code };
}

function toLine(texts: string[]): string {
  let line = "";
  for (const text of texts.map((part) => part.replace(/\s+/g, " ").trim())) {
    if (!text) continue;
    // Lo que no termina en un signo, como un título, se separa de lo que sigue.
    const separator = /[\p{L}\p{N})]$/u.test(line) ? " · " : line && " ";
    line += separator + text;
  }
  return truncate(line, TEXT_LENGTH);
}

function firstLines(code: string): string | null {
  const lines = code
    .split("\n")
    .filter((line) => line.trim())
    .slice(0, CODE_LINES)
    .map((line) => truncate(line, CODE_LINE_LENGTH));
  return lines.length > 0 ? lines.join("\n") : null;
}

/** Corta por caracteres completos: un emoji ocupa dos posiciones. */
function truncate(text: string, length: number): string {
  const characters = [...text];
  return characters.length > length
    ? `${characters.slice(0, length).join("").trimEnd()}…`
    : text;
}
