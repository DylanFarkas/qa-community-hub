import { expect, it } from "vitest";
import { groupByTheme } from "./themes";

const functional = { id: 7, name: "Pruebas funcionales", position: 1 };
const automation = { id: 3, name: "Automatización", position: 2 };
const tools = { id: 5, name: "Herramientas", position: 2 };

it("junta por tema, en el orden de las categorías y con lo último primero", () => {
  expect(
    groupByTheme([
      { id: 40, theme: tools },
      { id: 30, theme: automation },
      { id: 20, theme: functional },
      { id: 10, theme: automation },
    ]),
  ).toEqual([
    { theme: functional, ids: [20] },
    { theme: automation, ids: [30, 10] },
    { theme: tools, ids: [40] },
  ]);
});

it("no deja temas vacíos", () => {
  expect(groupByTheme([])).toEqual([]);
});
