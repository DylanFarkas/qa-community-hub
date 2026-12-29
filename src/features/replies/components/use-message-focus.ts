"use client";

import { useEffect, useState } from "react";

export function messageElementId(replyId: number): string {
  return `reply-${replyId}`;
}

/**
 * Lleva el foco a un mensaje del hilo cuando ya aparece en la página: el
 * formulario o el botón que lo tenía desaparece al terminar.
 */
export function useMessageFocus() {
  // Un objeto nuevo cada vez, para poder volver al mismo mensaje.
  const [target, setTarget] = useState<{ replyId: number }>();

  useEffect(() => {
    if (!target) return;
    document.getElementById(messageElementId(target.replyId))?.focus();
  }, [target]);

  return (replyId: number) => setTarget({ replyId });
}
