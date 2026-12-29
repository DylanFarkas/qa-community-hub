import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/features/auth/session";
import { ModerationLog } from "@/features/moderation/components/moderation-log";
import { moderationPath } from "@/features/moderation/paths";
import { listModerationActions } from "@/features/moderation/queries";
import { parsePostId } from "@/features/posts/paths";
import { cn } from "@/lib/utils";

type Props = PageProps<"/admin/moderation">;

export const metadata: Metadata = { title: "Moderación" };

export default function ModerationPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <Moderation searchParams={searchParams} />
    </Suspense>
  );
}

async function Moderation({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { before: rawBefore } = await searchParams;
  const before = typeof rawBefore === "string" ? parsePostId(rawBefore) : null;
  const { actions, nextBefore } = await listModerationActions(before);
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Moderación</h1>
        <p className="text-sm text-muted-foreground">
          Para retirar algo, ábrelo y usa el botón “Retirar”. Aquí queda el
          historial, sin el contenido.
        </p>
      </div>
      {actions.length > 0 ? (
        <ModerationLog actions={actions} />
      ) : (
        <p className="text-muted-foreground">
          {before ? "No hay más." : "No se ha retirado nada."}
        </p>
      )}
      {(before || nextBefore) && (
        <nav aria-label="Páginas" className="flex flex-wrap gap-2">
          {before && (
            <Link href={moderationPath(null)} className={linkClass}>
              Volver al principio
            </Link>
          )}
          {nextBefore && (
            <Link href={moderationPath(nextBefore)} className={linkClass}>
              Ver más
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
