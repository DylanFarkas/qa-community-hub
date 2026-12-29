"use client";

import { CheckIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { Button } from "@/components/ui/button";
import type { Attachment } from "@/features/attachments/files";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { moderateReply } from "@/features/moderation/actions";
import { ModerateButton } from "@/features/moderation/components/moderate-button";
import {
  createReply,
  deleteReply,
  updateReply,
} from "@/features/replies/actions";
import { ReplyForm } from "@/features/replies/components/reply-form";
import { SolutionButton } from "@/features/replies/components/solution-button";
import { useMessageFocus } from "@/features/replies/components/use-message-focus";
import { messageElementId } from "@/features/replies/message-id";
import { cn } from "@/lib/utils";

type MessageProps = {
  id: number;
  postId: number;
  authorName: string;
  isDeleted: boolean;
  /** Texto original, solo si lo escribió quien lo está viendo. */
  ownBody: string | null;
  /** Quien lo está viendo es administrador y no su autor. */
  canModerate: boolean;
  attachments: Attachment[];
  /** Vacío si no se puede guardar en favoritos. */
  isSaved?: boolean;
  isSolution: boolean;
  /** Es una respuesta y quien la ve hizo la pregunta. */
  canChooseSolution: boolean;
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
  canModerate,
  attachments,
  isSaved,
  isSolution,
  canChooseSolution,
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
      className={cn(
        "flex scroll-mt-4 flex-col gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isSolution && "border border-status-solved/50 p-4",
      )}
    >
      {isSolution && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-status-solved">
          <CheckIcon aria-hidden className="size-4" />
          Solución aceptada
        </p>
      )}
      {header}
      {isEditing ? (
        <ReplyForm
          label="Editar mensaje"
          submitLabel="Guardar cambios"
          defaultBody={ownBody}
          defaultAttachments={attachments}
          autoFocus
          action={(values, files) => updateReply(id, values, files)}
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
          {isSaved !== undefined && (
            <FavoriteButton target={{ reply_id: id }} isSaved={isSaved} />
          )}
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
                description="Se borrarán el texto y los archivos, y en el hilo quedará un aviso. No se puede deshacer."
                action={() => deleteReply(id)}
                onDeleted={() => focusMessage(id)}
              />
            </>
          )}
          {canModerate && (
            <ModerateButton
              variant="ghost"
              size="sm"
              label="Retirar"
              title={`¿Retirar este mensaje de ${authorName}?`}
              description="Se borrarán el texto y los archivos, y en el hilo quedará un aviso. No se puede deshacer."
              action={(values) => moderateReply(id, values)}
              onDone={() => focusMessage(id)}
            />
          )}
        </div>
      )}
      {!isDeleted && canChooseSolution && mode === "reading" && (
        <SolutionButton postId={postId} replyId={id} isSolution={isSolution} />
      )}
      {!isDeleted && mode === "replying" && (
        <ReplyForm
          label={`Tu comentario para ${authorName}`}
          submitLabel="Comentar"
          autoFocus
          action={(values, files) =>
            createReply({ postId, parentId: id }, values, files)
          }
          onSaved={(created) => backToReading(created.id)}
          onCancel={() => backToReading(id)}
        />
      )}
    </article>
  );
}
