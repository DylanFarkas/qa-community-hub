import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { NEW_POST_PATH } from "@/features/posts/paths";

export default function HomePage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  const user = await requireActiveUser();

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">
        Hola, {user.fullName}
      </h1>
      <p className="mt-2 text-muted-foreground">
        Aquí aparecerán las preguntas y publicaciones del Chapter.
      </p>
      <Link
        href={NEW_POST_PATH}
        className={buttonVariants({ size: "lg", className: "mt-6" })}
      >
        Nueva publicación
      </Link>
    </>
  );
}
