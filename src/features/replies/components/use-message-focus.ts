import { useEffect, useState } from "react";
import { messageElementId } from "@/features/replies/message-id";

/** Lleva el foco a un mensaje y lo resalta un momento, para ubicarlo. */
export function focusMessage(replyId: number) {
  const message = document.getElementById(messageElementId(replyId));
  if (!message) return;
  message.focus();
  message.animate(
    {
      backgroundColor: ["var(--muted)", "transparent"],
      boxShadow: ["0 0 0 8px var(--muted)", "0 0 0 8px transparent"],
    },
    { duration: 1200, easing: "ease-out" },
  );
}

/**
 * Lleva el foco a un mensaje del hilo cuando ya aparece en la página: el
 * formulario o el botón que lo tenía desaparece al terminar.
 */
export function useMessageFocus() {
  // Un objeto nuevo cada vez, para poder volver al mismo mensaje.
  const [target, setTarget] = useState<{ replyId: number }>();

  useEffect(() => {
    if (target) focusMessage(target.replyId);
  }, [target]);

  return (replyId: number) => setTarget({ replyId });
}
