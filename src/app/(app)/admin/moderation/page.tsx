import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Pager } from "@/components/pager";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { requireAdmin } from "@/features/auth/session";
import { ModerationLog } from "@/features/moderation/components/moderation-log";
import { moderationPath } from "@/features/moderation/paths";
import { listModerationActions } from "@/features/moderation/queries";
import { parsePostId } from "@/features/posts/paths";

type Props = PageProps<"/admin/moderation">;

export const metadata: Metadata = { title: "Moderación" };

export default function ModerationPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Moderation searchParams={searchParams} />
    </Suspense>
  );
}

async function Moderation({ searchParams }: Pick<Props, "searchParams">) {
  await requireAdmin();
  const { before: rawBefore } = await searchParams;
  const before = typeof rawBefore === "string" ? parsePostId(rawBefore) : null;
  const { actions, nextBefore } = await listModerationActions(before);

  return (
    <>
      <AdminHeader
        title="Moderación"
        description="Lo que se ha retirado, con su motivo. El contenido no se guarda"
      />
      <div className="mt-7">
        {actions.length > 0 ? (
          <ModerationLog actions={actions} />
        ) : before ? (
          <EmptyState title="No hay más" />
        ) : (
          <EmptyState
            title="No se ha retirado nada"
            description="Para retirar algo, ábrelo y elige “Retirar”"
          />
        )}
        <Pager
          first={
            before
              ? { href: moderationPath(null), label: "Volver al principio" }
              : null
          }
          next={
            nextBefore
              ? { href: moderationPath(nextBefore), label: "Ver más" }
              : null
          }
        />
      </div>
    </>
  );
}
