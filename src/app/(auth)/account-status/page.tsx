import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccessHeader } from "@/features/auth/components/access-header";
import { RecheckButton } from "@/features/auth/components/recheck-button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireAccount } from "@/features/auth/session";

export const metadata: Metadata = { title: "Estado de tu cuenta" };

export default function AccountStatusPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">Consultando tu cuenta…</p>
      }
    >
      <AccountStatus />
    </Suspense>
  );
}

async function AccountStatus() {
  const account = await requireAccount();
  if (account?.status === "active") redirect(HOME_PATH);

  if (account?.status === "pending") {
    return (
      <>
        <AccessHeader title="Falta que aprueben tu cuenta">
          {account.fullName}, un administrador debe activarla. Cuando te avise,
          vuelve a esta página
        </AccessHeader>
        <div className="grid gap-2">
          <RecheckButton />
          <SignOutButton
            variant="ghost"
            className="h-11 w-full rounded-full text-[0.9375rem]"
          />
        </div>
      </>
    );
  }

  return (
    <>
      <AccessHeader
        title={account ? "Tu cuenta está desactivada" : "Tu cuenta ya no existe"}
      >
        Si necesitas volver a entrar, habla con un administrador
      </AccessHeader>
      <SignOutButton
        variant="outline"
        className="h-11 w-full rounded-full text-[0.9375rem]"
      />
    </>
  );
}
