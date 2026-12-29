"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { FormField, type FormFieldProps } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<ComponentProps<typeof Input>, "id"> & FormFieldProps;

export function TextField({
  label,
  description,
  error,
  type = "text",
  className,
  ...props
}: TextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  return (
    <FormField label={label} description={description} error={error}>
      {(control) => (
        <div className="relative">
          <Input
            {...control}
            type={isPassword && revealed ? "text" : type}
            className={cn("h-10", isPassword && "pr-11", className)}
            {...props}
          />
          {isPassword && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-1 right-1 text-muted-foreground"
              aria-label="Mostrar contraseña"
              aria-pressed={revealed}
              onClick={() => setRevealed((value) => !value)}
            >
              {revealed ? <EyeOffIcon aria-hidden /> : <EyeIcon aria-hidden />}
            </Button>
          )}
        </div>
      )}
    </FormField>
  );
}
