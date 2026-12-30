"use client";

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

  return (
    <>
      {hasAvatar && (
        <ModerateButton
          title="¿Retirar esta fotografía?"
          description="Se borrará del perfil. La persona podrá subir otra."
          action={(values) => moderateAvatar(accountId, values)}
          onDone={() => setIsDone(true)}
        >
          Retirar fotografía
        </ModerateButton>
      )}
      <p
        ref={statusRef}
        role="status"
        tabIndex={-1}
        className="text-sm text-primary outline-none empty:absolute"
      >
        {isDone && !hasAvatar && "Retiraste la fotografía."}
      </p>
    </>
  );
}
