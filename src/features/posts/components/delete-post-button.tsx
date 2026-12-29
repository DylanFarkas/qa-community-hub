"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { HOME_PATH } from "@/features/auth/paths";
import { deletePost } from "@/features/posts/actions";
import { submitAction } from "@/lib/submit-action";

export function DeletePostButton({ postId }: { postId: number }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      setError(undefined);
      const result = await submitAction(() => deletePost(postId));
      if (!result.ok) {
        setError(
          result.message ?? "No se pudo eliminar. Inténtalo de nuevo.",
        );
        return;
      }
      startTransition(() => {
        setIsOpen(false);
        router.replace(HOME_PATH);
      });
    });
  }

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (isPending) return;
        setError(undefined);
        setIsOpen(nextOpen);
      }}
    >
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Eliminar
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-[calc(100%-2rem)]! sm:max-w-md!">
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar esta publicación?</AlertDialogTitle>
          <AlertDialogDescription>
            Se borrará para todo el equipo y no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FieldError>{error}</FieldError>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={confirm}
          >
            {isPending ? "Eliminando…" : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
