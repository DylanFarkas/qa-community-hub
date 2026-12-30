"use client";

import {
  BookmarkIcon,
  EllipsisIcon,
  ShieldCheckIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { FAVORITES_PATH } from "@/features/favorites/paths";
import { DOCK_ITEM_CLASS } from "@/features/navigation/components/dock-item";
import { MenuPopover } from "@/features/navigation/components/menu-popover";
import { ROW_CLASS } from "@/features/navigation/components/row";
import { ariaCurrent } from "@/features/navigation/current-section";
import { cn } from "@/lib/utils";

type MoreMenuProps = {
  profileHref: string;
  isAdmin: boolean;
  /** Cuentas por aprobar. */
  accountsCount: ReactNode;
};

/** En el móvil, lo que no cabe en la barra inferior. */
export function MoreMenu({
  profileHref,
  isAdmin,
  accountsCount,
}: MoreMenuProps) {
  const pathname = usePathname();
  const links = [
    { href: FAVORITES_PATH, label: "Favoritos", Icon: BookmarkIcon },
    { href: profileHref, label: "Mi perfil", Icon: UserRoundIcon },
    ...(isAdmin
      ? [
          {
            href: ACCOUNTS_PATH,
            label: "Administración",
            Icon: ShieldCheckIcon,
            count: accountsCount,
          },
        ]
      : []),
  ];

  return (
    <MenuPopover
      title="Más opciones"
      side="top"
      align="end"
      sideOffset={14}
      className="w-[calc(100vw-1.5rem)] max-w-sm bg-sidebar"
      trigger={
        <button
          type="button"
          data-slot="dock-link"
          className={DOCK_ITEM_CLASS}
        >
          <EllipsisIcon aria-hidden />
          Más
          {accountsCount}
        </button>
      }
    >
      {links.map(({ href, label, Icon, ...rest }) => (
        <Link
          key={href}
          href={href}
          aria-current={
            pathname === href ? "page" : ariaCurrent(href, pathname)
          }
          className={cn(ROW_CLASS, "h-11")}
        >
          <Icon aria-hidden />
          <span className="flex-1">{label}</span>
          {"count" in rest && rest.count}
        </Link>
      ))}
    </MenuPopover>
  );
}
