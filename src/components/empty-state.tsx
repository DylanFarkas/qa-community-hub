import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  /** Enlace o botón para dar el siguiente paso. */
  action?: ReactNode;
};

/** Lo que se ve en lugar de una lista vacía. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-14 text-center text-balance">
      <p className="font-medium">{title}</p>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
