import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { SIGN_IN_PATH } from "@/features/auth/paths";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">Crear cuenta</h1>
        <p className="text-sm text-muted-foreground">
          Un administrador debe aprobarla antes de que puedas entrar.
        </p>
      </div>
      <SignUpForm />
      <p className="text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href={SIGN_IN_PATH} className="text-primary underline">
          Ingresa
        </Link>
      </p>
    </>
  );
}
