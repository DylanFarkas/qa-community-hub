import type { ReactNode } from "react";

type AdminHeaderProps = {
  title: string;
  description?: string;
  /** Lo principal que se hace en la sección. */
  action?: ReactNode;
};

export function AdminHeader({ title, description, action }: AdminHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-2xl/8 font-semibold tracking-tight @2xl:text-[32px]/10 @2xl:tracking-[-0.015em]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </header>
  );
}
