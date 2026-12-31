"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type InboxLinkProps = {
  id: number;
  href: string;
  isCurrent: boolean;
  isReading: boolean;
  children: ReactNode;
};

/** Abre una notificación al lado; en el móvil, en lugar de la lista. */
export function InboxLink({
  id,
  href,
  isCurrent,
  isReading,
  children,
}: InboxLinkProps) {
  return (
    <Link
      href={href}
      data-notification={id}
      aria-current={isCurrent && isReading ? "true" : undefined}
      className={cn(
        "relative isolate grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-3 rounded-xl px-3 py-2.5 transition-colors outline-none hover:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        isCurrent && "@3xl:bg-sidebar-accent @3xl:hover:bg-sidebar-accent",
      )}
    >
      <Pending />
      {children}
    </Link>
  );
}

/** Se resalta al pulsarla, sin esperar a que llegue el mensaje. */
function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "absolute inset-0 -z-10 rounded-xl transition-colors",
        pending && "bg-sidebar-accent",
      )}
    />
  );
}
