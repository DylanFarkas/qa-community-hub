import { describe, expect, it } from "vitest";
import { formatMarkdown, type MarkdownFormat } from "@/lib/markdown-format";

/** Aplica un formato a un texto donde « y » marcan la selección. */
function format(name: MarkdownFormat, marked: string): string {
  const start = marked.indexOf("«");
  const end = marked.indexOf("»") - 1;
  const value = marked.replace(/[«»]/g, "");
  const result = formatMarkdown(name, value, start, end);
  const changed =
    value.slice(0, result.start) + result.text + value.slice(result.end);
  const [from, to] = result.selection;
  return `${changed.slice(0, from)}«${changed.slice(from, to)}»${changed.slice(to)}`;
}

describe("formatMarkdown", () => {
  it.each<[MarkdownFormat, string, string]>([
    ["bold", "un «botón» gris", "un **«botón»** gris"],
    ["bold", "un «botón »gris", "un **«botón»** gris"],
    ["bold", "un **«botón»** gris", "un «botón» gris"],
    ["bold", "hola «»", "hola **«texto»**"],
    ["code", "usa «npm»", "usa `«npm»`"],
    ["list", "«»", "- «elemento»"],
    ["list", "antes\nun«»o\ndespués", "antes\n- uno«»\ndespués"],
    ["list", "«uno\ndos»", "«- uno\n- dos»"],
    ["list", "«- uno\n- dos»", "«uno\ndos»"],
    ["quote", "«uno»", "> uno«»"],
    ["codeBlock", "«»", "```\n«código»\n```"],
    ["codeBlock", "mira «a = 1» y", "mira \n\n```\n«a = 1»\n```\n\n y"],
    ["link", "ver «guía»", "ver [guía](«https://»)"],
    ["link", "«»", "[«texto»](https://)"],
    ["mention", "hola«»", "hola @«»"],
    ["mention", "hola («»", "hola (@«»"],
  ])("%s: %j", (name, before, after) => {
    expect(format(name, before)).toBe(after);
  });

  it("separa una tabla del texto y conserva lo seleccionado", () => {
    expect(format("table", "Los «casos»\n\nfin")).toBe(
      "Los casos\n\n| «Caso» | Resultado |\n|---|---|\n| Dato | Valor |\n\nfin",
    );
  });
});
