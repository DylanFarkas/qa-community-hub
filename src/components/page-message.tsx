import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Mensaje que ocupa el lugar de una página que no se puede mostrar. */
export function PageMessage({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 px-4 py-16 text-center",
        className,
      )}
    >
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {children}
    </div>
  );
}
