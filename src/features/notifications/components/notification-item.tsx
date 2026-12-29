"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { markNotificationRead } from "@/features/notifications/actions";
import { submitAction } from "@/lib/submit-action";

type NotificationItemProps = {
  id: number;
  href: string;
  isRead: boolean;
  /** Cuándo llegó. */
  time: ReactNode;
  children: ReactNode;
};

/** Se marca como leída al abrirla o con su botón. */
export function NotificationItem({
  id,
  href,
  isRead,
  time,
  children,
}: NotificationItemProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function markRead() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() => markNotificationRead(id));
      if (!result.ok) {
        setError(result.message);
        return;
      }
      // El botón, que tenía el foco, desaparece.
      linkRef.current?.focus();
    });
  }

  return (
    <li className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <Link
          ref={linkRef}
          href={href}
          onClick={() => {
            if (!isRead) void submitAction(() => markNotificationRead(id));
          }}
          className="break-words underline-offset-3 hover:underline"
        >
          {children}
        </Link>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {time}
          {!isRead && <Badge>Sin leer</Badge>}
        </p>
        <FieldError>{error}</FieldError>
      </div>
      {!isRead && (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2.5 w-fit shrink-0 sm:ml-0"
          aria-disabled={isPending}
          onClick={isPending ? undefined : markRead}
        >
          Marcar como leída
        </Button>
      )}
    </li>
  );
}
