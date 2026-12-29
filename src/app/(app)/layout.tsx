import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { countPendingAccounts } from "@/features/accounts/queries";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireActiveUser } from "@/features/auth/session";
import { FAVORITES_PATH } from "@/features/favorites/paths";
import { memberPath } from "@/features/members/paths";
import { NotificationsLink } from "@/features/notifications/components/notifications-link";
import { getUnreadNotifications } from "@/features/notifications/queries";
import { PENDING_PATH } from "@/features/posts/paths";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4">
          <Link
            href={HOME_PATH}
            className="font-semibold tracking-tight text-primary"
          >
            Calidosos QA Hub
          </Link>
          <Suspense>
            <UserMenu />
          </Suspense>
        </div>
        <nav
          aria-label="Principal"
          className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-5 gap-y-2 px-4 pb-3 text-sm font-medium"
        >
          <Link href={HOME_PATH} className="hover:text-primary">
            Publicaciones
          </Link>
          <Link href={PENDING_PATH} className="hover:text-primary">
            Pendientes
          </Link>
          <Link href={FAVORITES_PATH} className="hover:text-primary">
            Favoritos
          </Link>
          <Suspense>
            <Notifications />
            <ProfileLink />
            <AdminLink />
          </Suspense>
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </>
  );
}

async function UserMenu() {
  const user = await requireActiveUser();

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="hidden truncate text-sm text-muted-foreground sm:block">
        {user.fullName}
      </span>
      <SignOutButton variant="outline" size="sm" />
    </div>
  );
}

async function Notifications() {
  const user = await requireActiveUser();
  return (
    <NotificationsLink
      userId={user.id}
      unread={await getUnreadNotifications()}
    />
  );
}

async function ProfileLink() {
  const { username } = await requireActiveUser();

  return (
    <Link href={memberPath(username)} className="hover:text-primary">
      Mi perfil
    </Link>
  );
}

/** Sin correos, este contador es el aviso de que alguien se registró. */
async function AdminLink() {
  const user = await requireActiveUser();
  if (user.role !== "admin") return null;
  const pending = await countPendingAccounts();

  return (
    <Link
      href={ACCOUNTS_PATH}
      className="flex items-center gap-1.5 hover:text-primary"
    >
      Administración
      {pending > 0 && (
        <Badge>
          {pending}
          <span className="sr-only"> cuentas por aprobar</span>
        </Badge>
      )}
    </Link>
  );
}
