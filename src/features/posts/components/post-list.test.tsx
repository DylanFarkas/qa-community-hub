import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PostList } from "./post-list";

const now = new Date("2026-12-31T12:00:00Z");

it("muestra los datos de cada publicación y enlaza a ella", () => {
  render(
    <PostList
      now={now}
      posts={[
        {
          id: 7,
          kind: "contribution",
          status: null,
          title: "Checklist de regresión",
          createdAt: "2026-12-29T03:00:00+00:00",
          editedAt: null,
          category: { id: 1, name: "Buenas prácticas" },
          author: { id: "a", fullName: "Ana Pérez", username: "ana.perez", jobTitle: null, avatarPath: null },
          tags: ["regresión"],
        },
      ]}
    />,
  );

  const item = within(screen.getByRole("list", { name: "Publicaciones" }));
  expect(
    item.getByRole("link", { name: "Checklist de regresión" }),
  ).toHaveAttribute("href", "/posts/7");
  expect(item.getByText("Aporte")).toBeInTheDocument();
  expect(item.getByText("Buenas prácticas")).toBeInTheDocument();
  expect(item.getByRole("link", { name: "Ana Pérez" })).toHaveAttribute(
    "href",
    "/members/ana.perez",
  );
  // Hora de Bogotá, cinco horas menos que UTC.
  expect(item.getByText("28 de diciembre de 2026")).toBeInTheDocument();
  expect(item.getByText("regresión")).toBeInTheDocument();
});

it("dice cuánto lleva esperando una pregunta, solo si está pendiente", () => {
  const question = {
    id: 8,
    kind: "question" as const,
    title: "¿Cómo pruebo esto?",
    createdAt: "2026-12-29T03:00:00+00:00",
    editedAt: null,
    category: { id: 1, name: "Consultas QA" },
    author: { id: "a", fullName: "Ana Pérez", username: "ana.perez", jobTitle: null, avatarPath: null },
    tags: [],
  };
  render(
    <PostList
      now={now}
      posts={[
        { ...question, status: "pending" },
        { ...question, id: 9, status: "in_conversation" },
      ]}
    />,
  );

  expect(screen.getAllByText(/Sin respuesta hace 2 días/)).toHaveLength(1);
  expect(screen.getByText("Pendiente")).toBeInTheDocument();
  expect(screen.getByText("En conversación")).toBeInTheDocument();
});
