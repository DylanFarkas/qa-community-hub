"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";
import { usePreference } from "@/lib/use-preference";

type RailTooltipProps = {
  label: ReactNode;
  /** El enlace o botón que se nombra. */
  children: ReactElement;
};

/** Nombre de un icono, a su lado, cuando el menú está contraído. */
export function RailTooltip({ label, children }: RailTooltipProps) {
  const isCollapsed = usePreference("sidebar") === "collapsed";

  return (
    <Tooltip.Root disabled={!isCollapsed}>
      <Tooltip.Trigger render={children} delay={80} />
      <Tooltip.Portal>
        {/* Repite, para la vista, el nombre que el icono ya tiene. */}
        <Tooltip.Positioner
          aria-hidden
          side="right"
          sideOffset={20}
          className="z-50"
        >
          <Tooltip.Popup className="flex items-center gap-2 rounded-lg bg-popover px-2.5 py-1.5 text-[0.8125rem]/4 whitespace-nowrap text-popover-foreground shadow-lg ring-1 ring-sidebar-border transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0">
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
