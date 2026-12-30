"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DOCK_ITEM_CLASS } from "@/features/navigation/components/dock-item";
import { ariaCurrent } from "@/features/navigation/current-section";

type DockLinkProps = {
  href: string;
  icon: ReactNode;
  label: string;
  count?: ReactNode;
};

/** Entrada de la barra inferior del móvil. */
export function DockLink({ href, icon, label, count }: DockLinkProps) {
  const pathname = usePathname();

  return (
    <Link
      href={href}
      data-slot="dock-link"
      aria-current={ariaCurrent(href, pathname)}
      className={DOCK_ITEM_CLASS}
    >
      {icon}
      {label}
      {count}
    </Link>
  );
}
