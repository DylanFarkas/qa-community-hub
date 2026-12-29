import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";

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
    </>
  );
}
