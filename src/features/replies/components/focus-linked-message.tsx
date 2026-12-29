"use client";

import { useEffect } from "react";

/**
 * Lleva al mensaje de un enlace como "/posts/5#reply-12". El hilo llega
 * después que el resto de la página, cuando el navegador ya buscó el destino.
 */
export function FocusLinkedMessage() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (/^reply-\d+$/.test(id)) document.getElementById(id)?.focus();
  }, []);

  return null;
}
