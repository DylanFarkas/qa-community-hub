import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Markdown } from "@/components/markdown";

const levels = (text: string, headingLevel?: number) => {
  render(<Markdown text={text} idPrefix="p1" headingLevel={headingLevel} />);
  return screen
    .getAllByRole("heading")
    .map(({ tagName, textContent }) => `${tagName} ${textContent}`);
};

it("empieza en el nivel de la página aunque se escriba con ###", () => {
  expect(levels("### Uno\n\ntexto\n\n### Dos")).toEqual(["H2 Uno", "H2 Dos"]);
});

it("no salta niveles y conserva cuál va dentro de cuál", () => {
  expect(levels("# A\n\n#### B\n\n###### C\n\n## D\n\n# E", 3)).toEqual([
    "H3 A",
    "H4 B",
    "H5 C",
    "H4 D",
    "H3 E",
  ]);
});

it("no pasa del nivel 6", () => {
  expect(levels("# A\n\n## B\n\n### C\n\n#### D", 4)).toEqual([
    "H4 A",
    "H5 B",
    "H6 C",
    "H6 D",
  ]);
});

it("conserva lo que se escribió, para el tamaño", () => {
  render(<Markdown text="### Uno" idPrefix="p1" />);
  expect(screen.getByRole("heading")).toHaveAttribute("data-depth", "3");
});
