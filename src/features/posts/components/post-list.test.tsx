import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { PostList } from "./post-list";

it("muestra los datos de cada publicación y enlaza a ella", () => {
  render(
    <PostList
      posts={[
        {
          id: 7,
          kind: "contribution",
          status: null,
          title: "Checklist de regresión",
          createdAt: "2026-12-29T03:00:00+00:00",
          editedAt: null,
          category: { id: 1, name: "Buenas prácticas" },
          author: { id: "a", fullName: "Ana Pérez", jobTitle: null },
          tags: ["regresión"],
        },
      ]}
    />,
  );

  const item = within(screen.getByRole("list", { name: "Publicaciones" }));
  expect(item.getByRole("link")).toHaveAttribute("href", "/posts/7");
  expect(item.getByText("Aporte")).toBeInTheDocument();
  expect(item.getByText("Buenas prácticas")).toBeInTheDocument();
  expect(item.getByText(/Ana Pérez/)).toBeInTheDocument();
  // Hora de Bogotá, cinco horas menos que UTC.
  expect(item.getByText("28 de diciembre de 2026")).toBeInTheDocument();
  expect(item.getByText("regresión")).toBeInTheDocument();
});
