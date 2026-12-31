"use client";

import { Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { moderateAvatar } from "@/features/moderation/actions";
import { ModerateButton } from "@/features/moderation/components/moderate-button";

export function ModerateAvatarButton({
  accountId,
  hasAvatar,
}: {
  accountId: string;
  hasAvatar: boolean;
}) {
  const statusRef = useRef<HTMLParagraphElement>(null);
  const [isDone, setIsDone] = useState(false);

  // El botón, que tenía el foco, desaparece.
  useEffect(() => {
    if (isDone) statusRef.current?.focus();
  }, [isDone]);

  if (!hasAvatar && !isDone) return null;
  return (
    <div className="mt-6 border-t pt-4">
      {hasAvatar && (
        <div className="-mx-2.5">
          <ModerateButton
            variant="ghost-destructive"
            size="row"
            title="¿Retirar esta fotografía?"
            description="Se borrará del perfil. La persona podrá subir otra."
            action={(values) => moderateAvatar(accountId, values)}
            onDone={() => setIsDone(true)}
          >
            <Trash2Icon aria-hidden />
            Retirar fotografía
          </ModerateButton>
        </div>
      )}
      <p
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className="text-[13px]/5 text-status-solved outline-none empty:absolute"
      >
        {isDone && !hasAvatar && "Retiraste la fotografía"}
      </p>
    </div>
  );
}
