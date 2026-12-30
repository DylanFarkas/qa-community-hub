"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { moderatePost } from "@/features/moderation/actions";
import { ModerateButton } from "@/features/moderation/components/moderate-button";
import { MODERATION_PATH } from "@/features/moderation/paths";

export function ModeratePostButton({
  postId,
  hasReplies,
}: {
  postId: number;
  hasReplies: boolean;
}) {
  const router = useRouter();

  return (
    <ModerateButton
      variant="ghost-destructive"
      size="row"
      title="¿Retirar esta publicación?"
      description={
        hasReplies
          ? "Se borrará para todo el equipo, con sus archivos y todas sus respuestas. No se puede deshacer."
          : "Se borrará para todo el equipo, con sus archivos. No se puede deshacer."
      }
      action={(values) => moderatePost(postId, values)}
      onDone={() => router.replace(MODERATION_PATH)}
    >
      <Trash2Icon aria-hidden />
      Retirar publicación
    </ModerateButton>
  );
}
