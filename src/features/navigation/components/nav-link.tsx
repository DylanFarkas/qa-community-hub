"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEventHandler, ReactNode } from "react";
import { RailTooltip } from "@/features/navigation/components/rail-tooltip";
import {
  LABEL_CLASS,
  ROW_CLASS,
} from "@/features/navigation/components/row";
import { ariaCurrent } from "@/features/navigation/current-section";
import { cn } from "@/lib/utils";

type NavLinkProps = {
  href: string;
  icon: ReactNode;
  label: string;
  count?: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  /** Para no marcarlo cuando lo actual es algo que contiene. */
  isMuted?: boolean;
};

/** Entrada del menú lateral. */
export function NavLink({
  href,
  icon,
  label,
  count,
  className,
  onClick,
  isMuted = false,
}: NavLinkProps) {
  const pathname = usePathname();

  return (
    <RailTooltip
      label={
        <>
          {label}
          {count}
        </>
      }
    >
      <Link
        href={href}
        onClick={onClick}
        aria-current={isMuted ? undefined : ariaCurrent(href, pathname)}
        className={cn(ROW_CLASS, className)}
      >
        {icon}
        <span className={LABEL_CLASS}>{label}</span>
        {count}
      </Link>
    </RailTooltip>
  );
}
