"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { FormField, type FormFieldProps } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<ComponentProps<typeof Input>, "id"> &
  FormFieldProps & {
    /** Más alto y con los extremos redondos, como en el ingreso. */
    pill?: boolean;
  };

export function TextField({
  label,
  description,
  error,
  details,
  pill = false,
  type = "text",
  className,
  ...props
}: TextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  return (
    <FormField label={label} description={description} error={error} details={details}>
      {(control) => (
        <div className="relative">
          <Input
            {...control}
            type={isPassword && revealed ? "text" : type}
            className={cn(
              "h-10",
              isPassword && "pr-11",
              pill && "h-11 rounded-full bg-background px-5 md:text-[15px]",
              pill && isPassword && "pr-13",
              className,
            )}
            {...props}
          />
          {isPassword && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(
                "absolute top-1 right-1 text-muted-foreground",
                pill && "top-1.5 right-2 rounded-full",
              )}
              aria-label="Mostrar contraseña"
              aria-pressed={revealed}
              onClick={() => setRevealed((value) => !value)}
            >
              {revealed ? <EyeIcon aria-hidden /> : <EyeOffIcon aria-hidden />}
            </Button>
          )}
        </div>
      )}
    </FormField>
  );
}
