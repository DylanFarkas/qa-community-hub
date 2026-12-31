"use client";

import type { KeyboardEvent, ReactNode } from "react";

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** Las flechas pasan de un enlace a otro; Enter lo abre. */
export function InboxKeys({ children }: { children: ReactNode }) {
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEPS[event.key];
    if (!step) return;
    const links = [...event.currentTarget.querySelectorAll("a")];
    const index = links.findIndex((link) => link === document.activeElement);
    if (index === -1) return;
    // Sin esto, además se desplazaría la lista.
    event.preventDefault();
    links.at(Math.min(Math.max(index + step, 0), links.length - 1))?.focus();
  }

  return <div onKeyDown={move}>{children}</div>;
}
