import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountList } from "@/features/accounts/components/account-list";
import { NewAccountButton } from "@/features/accounts/components/new-account-button";
import { listAccounts } from "@/features/accounts/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Cuentas" };

export default function AccountsPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <Accounts />
    </Suspense>
  );
}

async function Accounts() {
  const viewer = await requireAdmin();
  const accounts = await listAccounts();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Cuentas</h1>
        <NewAccountButton />
      </div>
      <AccountList accounts={accounts} viewerId={viewer.id} />
    </div>
  );
}
