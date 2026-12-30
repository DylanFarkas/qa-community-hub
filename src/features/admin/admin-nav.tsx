"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { ACTIVITY_PATH } from "@/features/activity/paths";
import { CATEGORIES_PATH } from "@/features/categories/paths";
import { MODERATION_PATH } from "@/features/moderation/paths";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { href: ACCOUNTS_PATH, label: "Cuentas" },
  { href: CATEGORIES_PATH, label: "Categorías" },
  { href: MODERATION_PATH, label: "Moderación" },
  { href: ACTIVITY_PATH, label: "Actividad" },
];

/** Secciones de la administración. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Administración"
      className="mb-6 flex flex-wrap gap-x-5 gap-y-2 border-b text-sm font-medium"
    >
      {SECTIONS.map(({ href, label }) => {
        const isCurrent = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 border-transparent pb-2 text-muted-foreground hover:text-foreground",
              isCurrent && "border-brand text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
