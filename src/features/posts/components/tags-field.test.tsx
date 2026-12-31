import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";
import { TagsField } from "@/features/posts/components/tags-field";

function setup(initial = "") {
  const onSubmit = vi.fn();
  function Example() {
    const [value, setValue] = useState(initial);
    return (
      <form onSubmit={onSubmit}>
        <TagsField
          ref={null}
          value={value}
          onChange={setValue}
          disabled={false}
        />
        <output>{value}</output>
      </form>
    );
  }
  render(<Example />);
  return {
    onSubmit,
    user: userEvent.setup(),
    input: screen.getByRole("textbox", { name: "Etiquetas (opcional)" }),
    value: () => screen.getByRole("status").textContent,
  };
}

it("agrega con coma, con Enter y al salir, sin enviar el formulario", async () => {
  const { user, input, value, onSubmit } = setup();
  await user.type(input, "Móvil,#API");
  expect(value()).toBe("móvil");
  await user.keyboard("{Enter}");
  expect(value()).toBe("móvil, api");
  await user.type(input, "c#");
  await user.tab();
  expect(value()).toBe("móvil, api, c#");
  expect(input).toHaveValue("");
  expect(onSubmit).not.toHaveBeenCalled();
});

it("separa una lista pegada y no repite etiquetas", async () => {
  const { user, input, value } = setup("api");
  await user.click(input);
  await user.paste("postman, API, regre");
  expect(value()).toBe("api, postman");
  expect(input).toHaveValue("regre");
});

it("quita con el botón o borrando, y conserva el foco", async () => {
  const { user, input, value } = setup("uno, dos, tres");
  await user.click(screen.getByRole("button", { name: "Quitar dos" }));
  expect(value()).toBe("uno, tres");
  expect(input).toHaveFocus();
  await user.keyboard("{Backspace}");
  expect(value()).toBe("uno");
});
