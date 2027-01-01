"use client";

import { ChevronDownIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Segunda columna de una hoja (PostSheet); sin espacio para ella, se despliega
 * bajo el título.
 */
export function DetailsPanel({
  label,
  summary,
  children,
}: {
  label: string;
  /** Lo que se ve sin desplegarlo. */
  summary: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <aside
      aria-label={label}
      className="mx-auto w-full max-w-190 px-5 @2xl:px-10 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:border-l @4xl:px-0"
    >
      <div className="border-y py-3 @4xl:sticky @4xl:top-3 @4xl:max-h-[calc(100dvh-1.5rem)] @4xl:overflow-y-auto @4xl:border-y-0 @4xl:px-5 @4xl:py-6">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => setIsOpen(!isOpen)}
          className="flex w-full items-center gap-3 rounded-md text-left outline-ring outline-none focus-visible:outline-2 focus-visible:outline-offset-4 @4xl:hidden"
        >
          {summary}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "ml-auto size-4.5 shrink-0 stroke-[1.75] text-muted-foreground transition-transform",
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
    </aside>
  );
}

/** Un dato dentro de una <dl>, con su nombre a la izquierda. */
export function Detail({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 text-sm/5",
        className,
      )}
    >
      <dt className="text-[0.8125rem]/5 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}
