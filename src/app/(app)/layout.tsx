import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireActiveUser } from "@/features/auth/session";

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
