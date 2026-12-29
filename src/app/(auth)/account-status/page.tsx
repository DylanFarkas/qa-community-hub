import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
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
        <h1 className="text-lg font-semibold">
          Tu cuenta está pendiente de aprobación
        </h1>
        <p className="text-sm text-muted-foreground">
          {account.fullName}, un administrador debe activarla antes de que
          puedas ver las publicaciones. Cuando te avise, vuelve a esta página.
        </p>
        <div className="flex flex-col gap-2">
          <RecheckButton />
          <SignOutButton variant="ghost" className="h-10 w-full" />
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-lg font-semibold">
        {account ? "Tu cuenta está desactivada" : "Tu cuenta ya no existe"}
      </h1>
      <p className="text-sm text-muted-foreground">
        Si necesitas volver a entrar, habla con un administrador.
      </p>
      <SignOutButton variant="outline" className="h-10 w-full" />
    </>
  );
}
