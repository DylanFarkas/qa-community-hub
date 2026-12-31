"use client";

import { CheckCheckIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { markAllNotificationsRead } from "@/features/notifications/actions";
import { submitAction } from "@/lib/submit-action";

/** Título de la bandeja, con el botón para marcarlas todas. */
export function InboxTitle({
  latestUnreadId = null,
}: {
  /** La más reciente sin leer; null si no hay. */
  latestUnreadId?: number | null;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function markAll(upTo: number) {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() => markAllNotificationsRead(upTo));
      if (result.ok) {
        // El botón, que tenía el foco, desaparece.
        titleRef.current?.focus();
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-3">
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-tight outline-none md:text-lg md:tracking-normal"
      >
        Notificaciones
      </h1>
      {latestUnreadId !== null && (
        <Button
          variant="ghost"
          size="lg"
          className="-mr-2.5 text-[13px] font-normal md:mr-0"
          aria-disabled={isPending}
          onClick={isPending ? undefined : () => markAll(latestUnreadId)}
        >
          <CheckCheckIcon
            aria-hidden
            className="stroke-[1.75] text-muted-foreground"
          />
          Marcar todas como leídas
        </Button>
      )}
      <FieldError className="basis-full">{error}</FieldError>
    </div>
  );
}
