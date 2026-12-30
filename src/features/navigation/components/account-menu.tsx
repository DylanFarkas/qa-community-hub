"use client";

import { ChevronsUpDownIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { MenuPopover } from "@/features/navigation/components/menu-popover";
import { ROW_CLASS } from "@/features/navigation/components/row";
import { usePreference } from "@/lib/use-preference";

type AccountMenuProps = {
  profileHref: string;
  /** Fotografía, nombre y cargo. */
  children: ReactNode;
};

/** La cuenta, al pie del menú lateral. */
export function AccountMenu({ profileHref, children }: AccountMenuProps) {
  const isCollapsed = usePreference("sidebar") === "collapsed";

  return (
    <MenuPopover
      title="Tu cuenta"
      side={isCollapsed ? "right" : "top"}
      align={isCollapsed ? "end" : "start"}
      sideOffset={isCollapsed ? 16 : 12}
      className="w-60"
      trigger={
        <button
          type="button"
          className="flex h-12 w-full items-center gap-3 overflow-hidden rounded-[10px] px-2 text-left whitespace-nowrap transition-colors outline-none hover:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-popup-open:bg-sidebar-hover"
        >
          <span className="sr-only">Tu cuenta: </span>
          {/* Llega después que el botón, y React descarta los clics sobre lo
              que aún no ha llegado: así los recibe el botón. */}
          <span className="pointer-events-none flex min-w-0 flex-1 items-center gap-3">
            {children}
          </span>
          <ChevronsUpDownIcon
            aria-hidden
            className="size-[18px] shrink-0 stroke-[1.75] text-sidebar-muted transition-opacity duration-200 rail:opacity-0"
          />
        </button>
      }
    >
      <Link href={profileHref} className={ROW_CLASS}>
        <UserRoundIcon aria-hidden />
        Mi perfil
      </Link>
    </MenuPopover>
  );
}
