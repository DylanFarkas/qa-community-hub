import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SIGN_UP_PATH } from "@/features/auth/paths";

export const metadata: Metadata = { title: "Ingresar" };

export default function SignInPage() {
  return (
    <>
      <h1 className="text-lg font-semibold">Ingresar</h1>
      <SignInForm />
      <p className="text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href={SIGN_UP_PATH} className="text-primary underline">
          Regístrate
        </Link>
      </p>
      <p className="text-sm text-muted-foreground">
        Si olvidaste la contraseña, pide una temporal a un administrador.
      </p>
    </>
  );
}
