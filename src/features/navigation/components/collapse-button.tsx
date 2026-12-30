"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { RailTooltip } from "@/features/navigation/components/rail-tooltip";
import { savePreference, usePreference } from "@/lib/use-preference";

/** Deja el menú solo en iconos, o lo vuelve a abrir. Se recuerda. */
export function CollapseButton() {
  const isCollapsed = usePreference("sidebar") === "collapsed";
  const Icon = isCollapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon;

  return (
    <RailTooltip label="Expandir">
      <button
        type="button"
        aria-label={isCollapsed ? "Expandir el menú" : "Contraer el menú"}
        onClick={() =>
          savePreference("sidebar", isCollapsed ? "expanded" : "collapsed")
        }
        className="grid size-10 shrink-0 place-items-center rounded-[10px] text-sidebar-muted transition-colors outline-none hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <Icon aria-hidden className="size-[18px] stroke-[1.75]" />
      </button>
    </RailTooltip>
  );
}
