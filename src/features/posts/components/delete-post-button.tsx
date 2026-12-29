"use client";

import { useRouter } from "next/navigation";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { HOME_PATH } from "@/features/auth/paths";
import { deletePost } from "@/features/posts/actions";

export function DeletePostButton({ postId }: { postId: number }) {
  const router = useRouter();

  return (
    <ConfirmDeleteButton
      title="¿Eliminar esta publicación?"
      description="Se borrará para todo el equipo y no se puede deshacer."
      action={() => deletePost(postId)}
      onDeleted={() => router.replace(HOME_PATH)}
    />
  );
}
