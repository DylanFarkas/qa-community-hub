"use client";

import type { ComponentProps } from "react";
import { FormField, type FormFieldProps } from "@/components/form-field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

type SelectFieldProps = Omit<ComponentProps<typeof NativeSelect>, "id"> &
  FormFieldProps & {
    placeholder: string;
    /** Permite volver a la opción vacía; por ejemplo, "Todos" en un filtro. */
    allowEmpty?: boolean;
    options: { value: string | number; label: string }[];
  };

export function SelectField({
  label,
  description,
  error,
  placeholder,
  allowEmpty = false,
  options,
  ...props
}: SelectFieldProps) {
  return (
    <FormField label={label} description={description} error={error}>
      {(control) => (
        <NativeSelect className="w-full *:[select]:h-10" {...control} {...props}>
          <NativeSelectOption value="" disabled={!allowEmpty}>
            {placeholder}
          </NativeSelectOption>
          {options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </FormField>
  );
}
