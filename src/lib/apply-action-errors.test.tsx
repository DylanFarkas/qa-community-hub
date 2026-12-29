import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import type { ActionFailure } from "@/lib/action-result";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { z } from "@/lib/zod";

const schema = z.object({
  title: z.string().min(1, "Escribe un título."),
});

function TestForm({ action }: { action: () => Promise<ActionFailure> }) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: "" },
  });
  const { errors } = formState;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async () => {
        applyActionErrors(setError, await action(), ["title"]);
      })}
    >
      <label htmlFor="title">Título</label>
      <input id="title" {...register("title")} />
      <p data-testid="field">{errors.title?.message}</p>
      <p data-testid="general">{errors.root?.serverError?.message}</p>
      <button>Guardar</button>
    </form>
  );
}

async function submit(failure: ActionFailure, title = "Hola") {
  const action = vi.fn(async () => failure);
  const user = userEvent.setup();
  render(<TestForm action={action} />);
  if (title) await user.type(screen.getByLabelText("Título"), title);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  return action;
}

describe("applyActionErrors", () => {
  it("no llama al servidor si la validación local falla", async () => {
    const action = await submit({ ok: false }, "");

    expect(await screen.findByText("Escribe un título.")).toBeVisible();
    expect(action).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor en su campo y lo enfoca", async () => {
    await submit({ ok: false, fieldErrors: { title: "Ya existe." } });

    expect(await screen.findByText("Ya existe.")).toBeVisible();
    expect(screen.getByLabelText("Título")).toHaveFocus();
    expect(screen.getByTestId("general")).toBeEmptyDOMElement();
  });

  it("muestra como general el error de un campo que no está en pantalla", async () => {
    await submit({ ok: false, fieldErrors: { categoryId: "No disponible." } });

    expect(await screen.findByText("No disponible.")).toBeVisible();
    expect(screen.getByTestId("field")).toBeEmptyDOMElement();
  });

  it("siempre informa algo, aunque el servidor no dé detalles", async () => {
    await submit({ ok: false });

    expect(await screen.findByText(/No se pudo completar/)).toBeVisible();
  });
});
