import type { Metadata } from "next";
import Link from "next/link";
import { AccessHeader } from "@/features/auth/components/access-header";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SIGN_UP_PATH } from "@/features/auth/paths";

export const metadata: Metadata = { title: "Ingresar" };

export default function SignInPage() {
  return (
    <>
      <AccessHeader title="Ingresa a tu cuenta">
        Preguntar, compartir, responder y aprender
      </AccessHeader>
      <SignInForm />
      <div className="grid gap-2 text-sm text-muted-foreground">
        <p>
          ¿No tienes cuenta?{" "}
          <Link
            href={SIGN_UP_PATH}
            className="text-link underline underline-offset-3"
          >
            Regístrate
          </Link>
        </p>
        <p>¿Olvidaste la contraseña? Pide una temporal a un administrador</p>
      </div>
    </>
  );
}
