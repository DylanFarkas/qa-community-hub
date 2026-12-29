"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { markAllNotificationsRead } from "@/features/notifications/actions";
import type { UnreadNotifications } from "@/features/notifications/queries";
import { submitAction } from "@/lib/submit-action";

/** Cuántas faltan por leer, con el botón para marcarlas todas. */
export function UnreadSummary({
  unread: { count, latestId },
}: {
  unread: UnreadNotifications;
}) {
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function markAll(upTo: number) {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() => markAllNotificationsRead(upTo));
      if (!result.ok) {
        setError(result.message);
        return;
      }
      // En otra transición, para que se lea ya el resumen actualizado.
      startTransition(() => summaryRef.current?.focus());
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          ref={summaryRef}
          tabIndex={-1}
          className="text-muted-foreground outline-none"
        >
          {count === 0 ? "No tienes nada sin leer." : `${count} sin leer.`}
        </p>
        {latestId !== null && (
          <Button
            variant="outline"
            aria-disabled={isPending}
            onClick={isPending ? undefined : () => markAll(latestId)}
          >
            Marcar todas como leídas
          </Button>
        )}
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}
