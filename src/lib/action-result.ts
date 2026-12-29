import { z } from "@/lib/zod";

export type FieldErrors = Record<string, string>;

/** Resultado común de las Server Actions. */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; message?: string; fieldErrors?: FieldErrors };

export type ActionFailure = Extract<ActionResult, { ok: false }>;

/** Para el código 42501 al guardar un texto que la persona no debe perder. */
export const NO_ACCESS_MESSAGE =
  "Tu sesión terminó o tu cuenta no está activa. Copia tu texto antes de volver a ingresar.";

/** Convierte un error de Zod en un resultado con un mensaje por campo. */
export function invalidInput(error: z.ZodError): ActionFailure {
  const { formErrors, fieldErrors } = z.flattenError(error);

  const firstByField: FieldErrors = {};
  for (const [field, messages] of Object.entries<string[] | undefined>(
    fieldErrors,
  )) {
    if (messages?.[0]) firstByField[field] = messages[0];
  }

  return { ok: false, message: formErrors[0], fieldErrors: firstByField };
}
