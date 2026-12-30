import { expect, it } from "vitest";
import { chooseAnswer, chooseFile } from "./feed";

const answers = [
  { id: 1, authorId: "beto" },
  { id: 2, authorId: "caro" },
  { id: 3, authorId: "ana" },
];
const question = {
  status: "in_conversation" as const,
  author: { id: "ana" },
  solutionId: null,
  answers,
};

it("muestra la solución antes que cualquier otra respuesta", () => {
  expect(chooseAnswer({ ...question, status: "solved", solutionId: 1 })).toBe(1);
});

it("sin solución, muestra lo último que dijo otra persona", () => {
  expect(chooseAnswer(question)).toBe(2);
});

it("lo que agrega quien pregunta no es una respuesta; en un aporte sí se ve", () => {
  const own = { ...question, answers: [answers[2]] };
  expect(chooseAnswer({ ...own, status: "pending" })).toBeNull();
  expect(chooseAnswer({ ...own, status: null })).toBe(3);
  expect(chooseAnswer({ ...own, status: null, answers: [] })).toBeNull();
});

it("prefiere una imagen a otros archivos", () => {
  const file = { path: "", size: 1 };
  const pdf = { ...file, id: 1, name: "a.pdf", mimeType: "application/pdf" };
  const image = { ...file, id: 2, name: "b.png", mimeType: "image/png" };
  expect(chooseFile([pdf, image])).toBe(image);
  expect(chooseFile([pdf])).toBe(pdf);
  expect(chooseFile([])).toBeNull();
});
