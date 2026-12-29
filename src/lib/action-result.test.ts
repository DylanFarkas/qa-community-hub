import { describe, expect, it } from "vitest";
import { invalidInput } from "@/lib/action-result";
import { z } from "@/lib/zod";

const schema = z
  .object({
    title: z.string().min(5, "Escribe al menos 5 caracteres.").max(10),
    email: z.email(),
  })
  .refine((v) => v.title !== v.email, "El título no puede ser el correo.");

function failureFor(value: unknown) {
  const result = schema.safeParse(value);
  if (result.success) throw new Error("Se esperaba un error de validación");
  return invalidInput(result.error);
}

describe("invalidInput", () => {
  it("devuelve un mensaje por campo", () => {
    const failure = failureFor({ title: "abc", email: "ana@example.com" });

    expect(failure.ok).toBe(false);
    expect(failure.fieldErrors).toEqual({
      title: "Escribe al menos 5 caracteres.",
    });
  });

  it("usa mensajes en español cuando la regla no define uno", () => {
    const failure = failureFor({ title: "Título", email: "no-es-correo" });

    expect(failure.fieldErrors?.email).toMatch(/inválid/i);
  });

  it("separa los errores que no son de un campo", () => {
    const failure = failureFor({ title: "a@b.co", email: "a@b.co" });

    expect(failure.message).toBe("El título no puede ser el correo.");
    expect(failure.fieldErrors).toEqual({});
  });
});
