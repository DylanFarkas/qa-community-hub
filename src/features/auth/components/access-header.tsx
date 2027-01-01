import type { ReactNode } from "react";

export function AccessHeader({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <h1 className="text-[1.75rem]/9 font-semibold tracking-[-0.03em] text-balance lg:text-4xl/11">
        {title}
      </h1>
      <p className="text-base/6 text-pretty text-muted-foreground">
        {children}
      </p>
    </div>
  );
}
