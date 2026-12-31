"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Pane } from "@/components/pane";
import { markNotificationRead } from "@/features/notifications/actions";
import { READING_TITLE_ID } from "@/features/notifications/paths";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type ReadingPaneProps = {
  id: number;
  /** La bandeja con esta notificación abierta. */
  path: string;
  /** Está en la dirección. Si no, es la primera y solo se ve donde cabe. */
  isOpen: boolean;
  isRead: boolean;
  children: ReactNode;
};

/** La notificación que se está leyendo: al verse, queda como leída. */
export function ReadingPane({
  id,
  path,
  isOpen,
  isRead,
  children,
}: ReadingPaneProps) {
  const router = useRouter();
  const paneRef = useRef<HTMLElement>(null);
  const shown = useRef({ id, isOpen });

  useEffect(() => {
    if (!paneRef.current?.checkVisibility()) return;
    // Queda en la dirección para que no la reemplace otra que llegue después.
    if (!isOpen) router.replace(path, { scroll: false });
    else if (!isRead) void submitAction(() => markNotificationRead(id));
  }, [id, path, isOpen, isRead, router]);

  // Sin espacio para las dos hojas, la que tenía el foco se oculta.
  useEffect(() => {
    const previous = shown.current;
    shown.current = { id, isOpen };
    if (previous.id === id && previous.isOpen === isOpen) return;
    const pane = paneRef.current;
    const linkTo = (target: number) =>
      pane?.parentElement?.querySelector<HTMLElement>(
        `[data-notification="${target}"]`,
      );
    if (isOpen && !linkTo(id)?.checkVisibility()) {
      document.getElementById(READING_TITLE_ID)?.focus({ preventScroll: true });
    } else if (!isOpen && !pane?.checkVisibility()) {
      linkTo(previous.id)?.focus();
    }
  }, [id, isOpen]);

  return (
    <Pane
      ref={paneRef}
      aria-labelledby={READING_TITLE_ID}
      className={cn("bg-card", !isOpen && "hidden @3xl:flex")}
    >
      {/* El de la lista, cuando no se ve. */}
      <h1 className="sr-only @3xl:hidden">Notificaciones</h1>
      {/* Otra notificación se lee desde el comienzo. */}
      <div key={id} className="flex-1 md:min-h-0 md:overflow-y-auto">
        {children}
      </div>
    </Pane>
  );
}
