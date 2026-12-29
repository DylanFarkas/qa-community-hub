import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import type { ActionFailure } from "@/lib/action-result";

const GENERIC_MESSAGE = "No se pudo completar la acción. Inténtalo de nuevo.";

/**
 * Muestra en el formulario los errores que devolvió una Server Action y
 * enfoca el primer campo con error. Lo que no corresponde a un campo visible
 * se muestra como error general, en `errors.root.serverError`.
 */
export function applyActionErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  failure: ActionFailure,
  fields: readonly FieldPath<T>[],
): void {
  const fieldErrors = failure.fieldErrors ?? {};
  const known = fields.filter((field) => fieldErrors[field]);

  known.forEach((field, index) =>
    setError(
      field,
      { type: "server", message: fieldErrors[field] },
      { shouldFocus: index === 0 },
    ),
  );

  const unknown = Object.keys(fieldErrors).find(
    (field) => !(fields as readonly string[]).includes(field),
  );
  const general =
    failure.message ??
    (unknown ? fieldErrors[unknown] : undefined) ??
    (known.length === 0 ? GENERIC_MESSAGE : undefined);

  if (general) {
    setError("root.serverError", { type: "server", message: general });
  }
}
