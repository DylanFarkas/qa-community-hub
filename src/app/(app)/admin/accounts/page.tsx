import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountManager } from "@/features/accounts/components/account-manager";
import { NewAccountButton } from "@/features/accounts/components/new-account-button";
import { listAccounts } from "@/features/accounts/queries";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Cuentas" };

export default function AccountsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Accounts />
    </Suspense>
  );
}

async function Accounts() {
  const viewer = await requireAdmin();
  const accounts = await listAccounts();

  return (
    <>
      <AdminHeader title="Cuentas" action={<NewAccountButton />} />
      <AccountManager accounts={accounts} viewerId={viewer.id} />
    </>
  );
}
