"use client";

import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ModerateDialog } from "@/features/moderation/components/moderate-dialog";

type ModerateButtonProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "size"
> &
  Pick<
    ComponentProps<typeof ModerateDialog>,
    "title" | "description" | "action" | "onDone"
  > & { children: ReactNode };

/** Botón que pide el motivo y retira contenido de otra persona. */
export function ModerateButton({
  variant = "outline",
  size,
  children,
  ...dialog
}: ModerateButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        ref={buttonRef}
        variant={variant}
        size={size}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        {children}
      </Button>
      <ModerateDialog
        {...dialog}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        finalFocus={buttonRef}
      />
    </>
  );
}
