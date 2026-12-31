import type { Metadata } from "next";
import Link from "next/link";
import { AccessHeader } from "@/features/auth/components/access-header";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { SIGN_IN_PATH } from "@/features/auth/paths";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <>
      <AccessHeader title="Crea tu cuenta">
        Un administrador la aprueba antes de que puedas entrar
      </AccessHeader>
      <SignUpForm />
      <p className="text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href={SIGN_IN_PATH} className="text-link underline underline-offset-3">
          Ingresa
        </Link>
      </p>
    </>
  );
}
