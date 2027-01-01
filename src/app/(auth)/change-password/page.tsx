import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccessHeader } from "@/features/auth/components/access-header";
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
      <AccessHeader title="Crea tu contraseña">
        Entraste con una temporal. Cámbiala para continuar
      </AccessHeader>
      <ChangePasswordForm />
      <SignOutButton
        variant="ghost"
        className="h-11 w-full rounded-full text-[0.9375rem]"
      />
    </>
  );
}
