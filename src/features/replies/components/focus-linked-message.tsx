"use client";

import { useEffect } from "react";
import { ANSWER_FORM_ID } from "@/features/posts/paths";
import { focusMessage } from "@/features/replies/components/use-message-focus";

/**
 * Lleva al mensaje de un enlace como "/posts/5#reply-12", o al campo para
 * responder si termina en "#answer". El hilo llega después que el resto de la
 * página, cuando el navegador ya buscó el destino.
 */
export function FocusLinkedMessage() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const replyId = /^reply-(\d+)$/.exec(id)?.[1];
    if (replyId) focusMessage(Number(replyId));
    if (id === ANSWER_FORM_ID) {
      document.getElementById(id)?.querySelector("textarea")?.focus();
    }
  }, []);

  return null;
}
