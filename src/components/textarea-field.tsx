"use client";

import type { ComponentProps } from "react";
import { FormField, type FormFieldProps } from "@/components/form-field";
import { Textarea } from "@/components/ui/textarea";

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, "id"> &
  FormFieldProps;

export function TextareaField({
  label,
  description,
  error,
  ...props
}: TextareaFieldProps) {
  return (
    <FormField label={label} description={description} error={error}>
      {(control) => <Textarea {...control} {...props} />}
    </FormField>
  );
}
