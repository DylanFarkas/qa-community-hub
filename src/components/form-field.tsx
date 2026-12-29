"use client";

import { useId, type ReactNode } from "react";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

export type FormFieldProps = {
  label: string;
  description?: string;
  error?: string;
};

type ControlProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/** Etiqueta, ayuda y error asociados al control que devuelve `children`. */
export function FormField({
  label,
  description,
  error,
  children,
}: FormFieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const describedBy = [
    description && `${id}-description`,
    error && `${id}-error`,
  ].filter(Boolean);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy.join(" ") || undefined,
      })}
      {description && (
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
