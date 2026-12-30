"use client";

import { useEffect } from "react";
import { ANSWER_FORM_ID } from "@/features/posts/paths";

/**
 * Lleva al mensaje de un enlace como "/posts/5#reply-12", o al campo para
 * responder si termina en "#answer". El hilo llega después que el resto de la
 * página, cuando el navegador ya buscó el destino.
 */
export function FocusLinkedMessage() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (/^reply-\d+$/.test(id)) document.getElementById(id)?.focus();
    if (id === ANSWER_FORM_ID) {
      document.getElementById(id)?.querySelector("textarea")?.focus();
    }
  }, []);

  return null;
}
