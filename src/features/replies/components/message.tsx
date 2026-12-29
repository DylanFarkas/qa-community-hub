"use client";

import { useState, type ReactNode } from "react";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { Button } from "@/components/ui/button";
import { createReply, deleteReply, updateReply } from "@/features/replies/actions";
import { ReplyForm } from "@/features/replies/components/reply-form";
import {
  messageElementId,
  useMessageFocus,
} from "@/features/replies/components/use-message-focus";

type MessageProps = {
  id: number;
  postId: number;
  authorName: string;
  isDeleted: boolean;
  /** Texto original, solo si lo escribió quien lo está viendo. */
  ownBody: string | null;
  header: ReactNode;
  children: ReactNode;
};

/** Un mensaje del hilo, con lo que se puede hacer con él. */
export function Message({
  id,
  postId,
  authorName,
  isDeleted,
  ownBody,
  header,
  children,
}: MessageProps) {
  const [mode, setMode] = useState<"reading" | "replying" | "editing">(
    "reading",
  );
  const focusMessage = useMessageFocus();
  const isEditing = mode === "editing" && ownBody !== null;

  function backToReading(replyId: number) {
    setMode("reading");
    focusMessage(replyId);
  }

  return (
    <article
      id={messageElementId(id)}
      tabIndex={-1}
      aria-label={`Mensaje de ${authorName}`}
      className="flex scroll-mt-4 flex-col gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {header}
      {isEditing ? (
        <ReplyForm
          label="Editar mensaje"
          submitLabel="Guardar cambios"
          defaultBody={ownBody}
          autoFocus
          action={(values) => updateReply(id, values)}
          onSaved={() => backToReading(id)}
          onCancel={() => backToReading(id)}
        />
      ) : (
        children
      )}
      {!isDeleted && mode === "reading" && (
        <div className="-ml-2.5 flex flex-wrap gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMode("replying")}
          >
            Comentar
          </Button>
          {ownBody !== null && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMode("editing")}
              >
                Editar
              </Button>
              <ConfirmDeleteButton
                variant="ghost"
                size="sm"
                title="¿Eliminar este mensaje?"
                description="Se borrará el texto y en el hilo quedará un aviso. No se puede deshacer."
                action={() => deleteReply(id)}
                onDeleted={() => focusMessage(id)}
              />
            </>
          )}
        </div>
      )}
      {!isDeleted && mode === "replying" && (
        <ReplyForm
          label={`Tu comentario para ${authorName}`}
          submitLabel="Comentar"
          autoFocus
          action={(values) => createReply({ postId, parentId: id }, values)}
          onSaved={(created) => backToReading(created.id)}
          onCancel={() => backToReading(id)}
        />
      )}
    </article>
  );
}
