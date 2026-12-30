import { render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { FeedPost } from "@/features/posts/feed";
import { PostList } from "./post-list";

vi.mock("@/features/favorites/actions", () => ({ setFavorite: vi.fn() }));

const now = new Date("2026-12-31T12:00:00Z");

const question: FeedPost = {
  id: 7,
  kind: "question",
  status: "pending",
  title: "¿Cómo pruebo esto?",
  createdAt: "2026-12-29T03:00:00+00:00",
  editedAt: null,
  category: { id: 1, name: "Consultas QA" },
  author: {
    id: "ana",
    fullName: "Ana Pérez",
    username: "ana.perez",
    jobTitle: null,
    avatarPath: null,
  },
  tags: [],
  excerpt: { text: "Falla solo en la mañana.", code: null },
  file: null,
  isSaved: false,
  answer: null,
  answerCount: 0,
};

const answer = {
  id: 12,
  text: "Usa un servicio simulado.",
  isSolution: false,
  createdAt: "2026-12-31T10:00:00+00:00",
  author: { fullName: "Beto Ruiz", username: "beto.ruiz", avatarPath: null },
};

function renderPosts(posts: FeedPost[], userId = "otra") {
  render(<PostList posts={posts} now={now} userId={userId} />);
  return within(screen.getByRole("list", { name: "Publicaciones" }));
}

it("muestra la publicación y enlaza a ella y a su autor", () => {
  const list = renderPosts([
    { ...question, kind: "contribution", status: null, createdAt: "2026-12-20T03:00:00+00:00" },
  ]);

  expect(
    list.getByRole("link", { name: "¿Cómo pruebo esto?" }),
  ).toHaveAttribute("href", "/posts/7");
  expect(list.getByRole("link", { name: "Ana Pérez" })).toHaveAttribute(
    "href",
    "/members/ana.perez",
  );
  expect(list.getByText("Falla solo en la mañana.")).toBeInTheDocument();
  expect(list.getByText(/Consultas QA/)).toBeInTheDocument();
  expect(list.getByText("Aporte")).toBeInTheDocument();
  // Hora de Bogotá, cinco horas menos que UTC.
  expect(list.getByText("19 de diciembre de 2026")).toBeInTheDocument();
  expect(
    list.getByRole("button", { name: "Guardar en favoritos" }),
  ).toHaveAccessibleDescription("¿Cómo pruebo esto?");
});

it("invita a responder una pregunta pendiente, salvo a quien la hizo", () => {
  const list = renderPosts([question, { ...question, id: 8, author: { ...question.author, id: "yo" } }], "yo");

  expect(list.getAllByText("Sin respuesta hace 2 días")).toHaveLength(2);
  const reply = list.getByRole("link", { name: "Responder" });
  expect(reply).toHaveAttribute("href", "/posts/7#answer");
  expect(reply).toHaveAccessibleDescription("¿Cómo pruebo esto?");
});

it("muestra la respuesta y cuántas más hay", () => {
  const talking = { ...question, status: "in_conversation" as const, answer };
  const list = renderPosts([
    { ...talking, answerCount: 1 },
    { ...talking, id: 8, answerCount: 2 },
    { ...talking, id: 9, answerCount: 4 },
  ]);

  expect(list.getAllByText("En conversación")).toHaveLength(3);
  expect(list.getAllByText("Usa un servicio simulado.")).toHaveLength(3);
  expect(list.getAllByRole("link", { name: "Beto Ruiz" })).toHaveLength(3);
  expect(list.getAllByText("hace 2 horas")).toHaveLength(3);
  expect(
    list.getAllByRole("link", { name: /^Ver/ }).map((link) => link.textContent),
  ).toEqual(["Ver la otra respuesta", "Ver las otras 3 respuestas"]);
  expect(list.queryByText(/Sin respuesta/)).not.toBeInTheDocument();
});

it("dice cuál es la solución", () => {
  const list = renderPosts([
    { ...question, status: "solved", answerCount: 1, answer: { ...answer, isSolution: true } },
  ]);
  expect(list.getByText("Solucionada")).toBeInTheDocument();
  expect(list.getByText("Solución")).toBeInTheDocument();
});

it("muestra la evidencia: código, imagen o archivo", () => {
  const file = { id: 3, path: "a/b", name: "error.png", mimeType: "image/png", size: 2048 };
  const list = renderPosts([
    { ...question, excerpt: { text: "", code: "await page.click();" }, file },
    { ...question, id: 8, file: { ...file, name: "casos.xlsx", mimeType: "application/zip" } },
  ]);

  expect(list.getByText("await page.click();")).toBeInTheDocument();
  expect(
    list.getByRole("img", { name: "Imagen adjunta: error.png" }),
  ).toHaveAttribute("src", "/files/3");
  expect(list.getByText("casos.xlsx")).toBeInTheDocument();
  expect(list.getByText("2 KB")).toBeInTheDocument();
});
