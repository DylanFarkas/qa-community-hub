"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

type TabScrollerProps = ComponentProps<"nav"> & {
  /** Cambia cuando se elige otra pestaña. */
  current: string;
};

/**
 * Pestañas que en pantallas estrechas no caben todas. Deja a la vista la
 * elegida y la que recibe el foco con el teclado.
 */
export function TabScroller({
  current,
  className,
  ...props
}: TabScrollerProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const tab = ref.current?.querySelector("[aria-current]");
    if (ref.current && tab) center(ref.current, tab);
  }, [current]);

  return (
    <nav
      ref={ref}
      // Con el cursor no: la pestaña se movería antes de terminar el clic.
      onFocus={({ currentTarget, target }) => {
        if (target.matches(":focus-visible")) center(currentTarget, target);
      }}
      className={cn("no-scrollbar flex overflow-x-auto", className)}
      {...props}
    />
  );
}

/** Solo de lado: scrollIntoView también movería la página. */
function center(scroller: Element, tab: Element) {
  const outer = scroller.getBoundingClientRect();
  const inner = tab.getBoundingClientRect();
  scroller.scrollLeft +=
    inner.left + inner.width / 2 - (outer.left + outer.width / 2);
}
