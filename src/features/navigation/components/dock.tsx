import {
  BellIcon,
  ClockIcon,
  MessagesSquareIcon,
  PlusIcon,
} from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { HOME_PATH } from "@/features/auth/paths";
import type { Account } from "@/features/auth/session";
import { memberPath } from "@/features/members/paths";
import { DockLink } from "@/features/navigation/components/dock-link";
import { MoreMenu } from "@/features/navigation/components/more-menu";
import {
  AccountsCount,
  PendingCount,
} from "@/features/navigation/components/server-counts";
import { UnreadCount } from "@/features/navigation/components/unread-count";
import { NOTIFICATIONS_PATH } from "@/features/notifications/paths";
import { NEW_POST_PATH, PENDING_PATH } from "@/features/posts/paths";

/** Barra del menú móvil. También sirve de silueta mientras carga. */
export function DockPanel({ children }: { children?: ReactNode }) {
  return (
    <div
      data-slot="dock"
      className="fixed inset-x-3 bottom-3 z-30 min-h-16 rounded-[22px] bg-sidebar p-1.5 shadow-[0_12px_32px_oklch(0.2_0.02_255/14%)] ring-1 ring-sidebar-border md:hidden"
    >
      {children}
    </div>
  );
}

/** Menú del móvil, al alcance del pulgar. */
export function Dock({ user }: { user: Account }) {
  return (
    <DockPanel>
      <nav aria-label="Principal" className="grid grid-cols-5 gap-0.5">
        <DockLink
          href={HOME_PATH}
          icon={<MessagesSquareIcon aria-hidden />}
          label="Inicio"
        />
        <DockLink
          href={PENDING_PATH}
          icon={<ClockIcon aria-hidden />}
          label="Pendientes"
          count={
            <Suspense>
              <PendingCount />
            </Suspense>
          }
        />
        <Link
          href={NEW_POST_PATH}
          aria-label="Nueva publicación"
          className="group grid h-13 place-items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid size-10 place-items-center rounded-[13px] bg-primary text-primary-foreground transition-colors group-hover:bg-primary/85">
            <PlusIcon aria-hidden className="size-5 stroke-[1.75]" />
          </span>
        </Link>
        <DockLink
          href={NOTIFICATIONS_PATH}
          icon={<BellIcon aria-hidden />}
          label="Avisos"
          count={<UnreadCount />}
        />
        <MoreMenu
          profileHref={memberPath(user.username)}
          isAdmin={user.role === "admin"}
          accountsCount={
            user.role === "admin" && (
              <Suspense>
                <AccountsCount />
              </Suspense>
            )
          }
        />
      </nav>
    </DockPanel>
  );
}
