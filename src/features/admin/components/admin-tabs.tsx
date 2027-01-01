"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TabScroller } from "@/components/tab-scroller";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { ADMIN_SECTIONS } from "@/features/admin/sections";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import { cn } from "@/lib/utils";

/**
 * Las secciones, cuando el menú lateral no las muestra: en el móvil o si está
 * contraído.
 */
export function AdminTabs({ pendingAccounts }: { pendingAccounts: number }) {
  const pathname = usePathname();

  return (
    <TabScroller
      current={pathname}
      aria-label="Administración"
      className="-mx-5 mb-5 px-3 md:not-in-data-[sidebar=collapsed]:hidden @2xl:-mx-3 @2xl:mb-6 @2xl:px-0"
    >
      {ADMIN_SECTIONS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={cn(TAB_CLASS, "px-2.5 @2xl:px-3")}
        >
          {label}
          {href === ACCOUNTS_PATH && pendingAccounts > 0 && (
            <span className="text-[0.8125rem] font-normal tabular-nums opacity-75">
              {pendingAccounts}
              <span className="sr-only"> por aprobar</span>
            </span>
          )}
        </Link>
      ))}
    </TabScroller>
  );
}
