"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Muestra el comienzo de lo que es muy largo, con un botón para verlo todo. */
export function LongContent({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isLong, setIsLong] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const content = contentRef.current;
    const frame = content?.parentElement;
    if (!content || !frame || isExpanded) return;
    // Cambia de alto cuando llegan las imágenes o cambia el ancho.
    const observer = new ResizeObserver(() =>
      setIsLong(content.offsetHeight > frame.clientHeight + 1),
    );
    observer.observe(content);
    return () => observer.disconnect();
  }, [isExpanded]);

  return (
    <>
      <div
        className={cn(
          !isExpanded && "max-h-120 overflow-hidden",
          !isExpanded &&
            isLong &&
            "mask-b-from-[calc(100%-6rem)] has-focus-visible:mask-none",
        )}
      >
        <div ref={contentRef} className="flow-root">
          {children}
        </div>
      </div>
      {isLong && (
        <Button
          variant="ghost"
          className="mt-2 -ml-2.5 text-[0.8125rem] font-normal text-link hover:text-link"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "Mostrar menos" : "Mostrar todo"}
        </Button>
      )}
    </>
  );
}
