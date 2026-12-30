import {
  BellIcon,
  BookmarkIcon,
  ClockIcon,
  ShieldCheckIcon,
  SquarePenIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { HOME_PATH } from "@/features/auth/paths";
import type { Account } from "@/features/auth/session";
import { FAVORITES_PATH } from "@/features/favorites/paths";
import { memberPath } from "@/features/members/paths";
import { AccountMenu } from "@/features/navigation/components/account-menu";
import {
  AccountIdentity,
  AccountSummary,
} from "@/features/navigation/components/account-summary";
import { CollapseButton } from "@/features/navigation/components/collapse-button";
import { NavLink } from "@/features/navigation/components/nav-link";
import { PostsNav } from "@/features/navigation/components/posts-nav";
import { RailTooltip } from "@/features/navigation/components/rail-tooltip";
import { LABEL_CLASS } from "@/features/navigation/components/row";
import { SearchLink } from "@/features/navigation/components/search-link";
import {
  AccountsCount,
  PendingCount,
} from "@/features/navigation/components/server-counts";
import { UnreadCount } from "@/features/navigation/components/unread-count";
import { WaitingQuestion } from "@/features/navigation/components/waiting-question";
import { NOTIFICATIONS_PATH } from "@/features/notifications/paths";
import { NEW_POST_PATH, PENDING_PATH } from "@/features/posts/paths";
import type { Category } from "@/features/posts/queries";

/** Panel del menú. También sirve de silueta mientras carga. */
export function SidebarPanel({ children }: { children?: ReactNode }) {
  return (
    <aside
      aria-label="Menú"
      data-slot="sidebar"
      className="sticky top-3 z-30 my-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-64 shrink-0 flex-col overflow-hidden rounded-[18px] bg-sidebar text-sm shadow-[0_12px_32px_oklch(0.2_0.02_255/7%)] ring-1 ring-sidebar-border transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:flex dark:shadow-none rail:w-16"
    >
      {children}
    </aside>
  );
}

/** Menú lateral, desde pantallas medianas. */
export function Sidebar({
  user,
  categories,
}: {
  user: Account;
  categories: Category[];
}) {
  return (
    <SidebarPanel>
      <div className="flex h-16 shrink-0 items-center gap-px px-3">
        <CollapseButton />
        <Link
          href={HOME_PATH}
          className="rounded-md px-1 text-[15px] font-medium whitespace-nowrap text-sidebar-foreground transition-[opacity,visibility] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring rail:invisible rail:opacity-0"
        >
          Calidosos QA Hub
        </Link>
      </div>

      <div className="shrink-0 px-3 pb-4">
        <RailTooltip label="Nueva publicación">
          <Link
            href={NEW_POST_PATH}
            className="flex h-10 items-center gap-3 overflow-hidden rounded-[10px] bg-primary px-[11px] font-medium whitespace-nowrap text-primary-foreground transition-colors outline-none hover:bg-primary/85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
          >
            <SquarePenIcon
              aria-hidden
              className="size-[18px] shrink-0 stroke-[1.75]"
            />
            <span className={LABEL_CLASS}>Nueva publicación</span>
          </Link>
        </RailTooltip>
      </div>

      <nav
        aria-label="Principal"
        className="no-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto mask-b-from-[calc(100%-1.25rem)] px-3 pb-5"
      >
        <ul className="flex flex-col gap-1">
          <li>
            <SearchLink />
          </li>
          <PostsNav categories={categories} />
          <li>
            <NavLink
              href={PENDING_PATH}
              icon={<ClockIcon aria-hidden />}
              label="Pendientes"
              count={
                <Suspense>
                  <PendingCount />
                </Suspense>
              }
            />
          </li>
          <li>
            <NavLink
              href={NOTIFICATIONS_PATH}
              icon={<BellIcon aria-hidden />}
              label="Notificaciones"
              count={<UnreadCount />}
            />
          </li>
          <li>
            <NavLink
              href={FAVORITES_PATH}
              icon={<BookmarkIcon aria-hidden />}
              label="Favoritos"
            />
          </li>
          {user.role === "admin" && (
            <li className="mt-4">
              <NavLink
                href={ACCOUNTS_PATH}
                icon={<ShieldCheckIcon aria-hidden />}
                label="Administración"
                count={
                  <Suspense>
                    <AccountsCount />
                  </Suspense>
                }
              />
            </li>
          )}
        </ul>
      </nav>

      <Suspense>
        <WaitingQuestion />
      </Suspense>
      <div className="shrink-0 border-t border-sidebar-border p-2">
        <AccountMenu profileHref={memberPath(user.username)}>
          <Suspense fallback={<AccountIdentity fullName={user.fullName} />}>
            <AccountSummary username={user.username} />
          </Suspense>
        </AccountMenu>
      </div>
    </SidebarPanel>
  );
}
