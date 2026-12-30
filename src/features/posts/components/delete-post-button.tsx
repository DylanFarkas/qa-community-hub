"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import { HOME_PATH } from "@/features/auth/paths";
import { deletePost } from "@/features/posts/actions";

export function DeletePostButton({ postId }: { postId: number }) {
  const router = useRouter();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        ref={buttonRef}
        variant="ghost-destructive"
        size="row"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <Trash2Icon aria-hidden />
        Eliminar
      </Button>
      <ConfirmDeleteDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        finalFocus={buttonRef}
        title="¿Eliminar esta publicación?"
        description="Se borrará para todo el equipo y no se puede deshacer."
        action={() => deletePost(postId)}
        onDeleted={() => router.replace(HOME_PATH)}
      />
    </>
  );
}
