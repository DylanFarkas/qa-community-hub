"use client";

import { Trash2Icon } from "lucide-react";
import { useEffect, useRef } from "react";
import { moderateAvatar } from "@/features/moderation/actions";
import { ModerateButton } from "@/features/moderation/components/moderate-button";
import { CONTENT_ID } from "@/lib/content-id";
import { notify } from "@/lib/notify";

export function ModerateAvatarButton({
  accountId,
  hasAvatar,
}: {
  accountId: string;
  hasAvatar: boolean;
}) {
  const isDone = useRef(false);

  // El botón, que tenía el foco, desaparece.
  useEffect(() => {
    if (hasAvatar || !isDone.current) return;
    isDone.current = false;
    document.getElementById(CONTENT_ID)?.focus({ preventScroll: true });
  }, [hasAvatar]);

  if (!hasAvatar) return null;
  return (
    <div className="mt-6 border-t pt-4 *:-mx-2.5 *:w-[calc(100%+1.25rem)]">
      <ModerateButton
        variant="ghost-destructive"
        size="row"
        title="¿Retirar esta fotografía?"
        description="Se borrará del perfil. La persona podrá subir otra."
        action={(values) => moderateAvatar(accountId, values)}
        onDone={() => {
          isDone.current = true;
          notify.success("Retiraste la fotografía");
        }}
      >
        <Trash2Icon aria-hidden />
        Retirar fotografía
      </ModerateButton>
    </div>
  );
}
