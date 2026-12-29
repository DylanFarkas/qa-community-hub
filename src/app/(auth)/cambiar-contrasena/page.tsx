import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireAccount } from "@/features/auth/session";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default function ChangePasswordPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">Consultando tu cuenta…</p>
      }
    >
      <ChangePassword />
    </Suspense>
  );
}

async function ChangePassword() {
  const account = await requireAccount();
  if (!account?.mustChangePassword) redirect(HOME_PATH);

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">Crea tu contraseña</h1>
        <p className="text-sm text-muted-foreground">
          Entraste con una contraseña temporal. Cámbiala para continuar.
        </p>
      </div>
      <ChangePasswordForm />
      <SignOutButton variant="ghost" className="h-10 w-full" />
    </>
  );
}
