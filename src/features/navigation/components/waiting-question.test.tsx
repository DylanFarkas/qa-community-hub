import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getPendingQuestions } from "@/features/posts/queries";
import { WaitingQuestion } from "./waiting-question";

vi.mock("@/features/posts/queries", () => ({ getPendingQuestions: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

async function renderWithOldest(createdAt: string | null) {
  vi.mocked(getPendingQuestions).mockResolvedValue({
    count: createdAt ? 3 : 0,
    oldest: createdAt
      ? [{ id: 7, title: "¿Cómo borro un registro?", createdAt, authorId: "ana" }]
      : [],
  });
  render(await WaitingQuestion());
}

test("lleva a la pregunta que más tiempo ha esperado", async () => {
  await renderWithOldest("2026-12-27T11:00:00Z");
  const link = screen.getByRole("link", { name: /¿Cómo borro un registro\?/ });
  expect(link).toHaveAttribute("href", "/posts/7");
  expect(link).toHaveTextContent("3 días sin respuesta");
});

test.each([
  ["no hay pendientes", null],
  ["todavía no pasa un día", "2026-12-29T12:00:01Z"],
])("no aparece si %s", async (_, createdAt) => {
  await renderWithOldest(createdAt);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
