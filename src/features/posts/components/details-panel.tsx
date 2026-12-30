"use client";

import { ChevronDownIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Siempre visible en su columna; sin espacio para ella, se despliega. */
export function DetailsPanel({
  summary,
  children,
}: {
  /** Lo que se ve sin desplegarlo. */
  summary: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-y py-3 @4xl:sticky @4xl:top-3 @4xl:max-h-[calc(100dvh-1.5rem)] @4xl:overflow-y-auto @4xl:border-y-0 @4xl:px-5 @4xl:py-6">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 rounded-md text-left outline-ring outline-none focus-visible:outline-2 focus-visible:outline-offset-4 @4xl:hidden"
      >
        {summary}
        <span className="sr-only">Detalles y acciones</span>
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "ml-auto size-[18px] shrink-0 stroke-[1.75] text-muted-foreground transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <div
        id={id}
        className={cn("pt-4 @4xl:block @4xl:pt-0", !isOpen && "hidden")}
      >
        {children}
      </div>
    </div>
  );
}
