"use client";

import { CircleCheckIcon, MessageCircleIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Attachment } from "@/features/attachments/files";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { createReply, updateReply } from "@/features/replies/actions";
import { MessageMenu } from "@/features/replies/components/message-menu";
import { ReplyForm } from "@/features/replies/components/reply-form";
import { SolutionButton } from "@/features/replies/components/solution-button";
import { useMessageFocus } from "@/features/replies/components/use-message-focus";
import { messageElementId } from "@/features/replies/message-id";
import { cn } from "@/lib/utils";

type MessageProps = {
  id: number;
  postId: number;
  authorName: string;
  isComment: boolean;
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
  /** La pregunta ya tiene solución, sea o no este mensaje. */
  isSolved: boolean;
  header: ReactNode;
  children: ReactNode;
};

/** Un mensaje del hilo, con lo que se puede hacer con él. */
export function Message({
  id,
  postId,
  authorName,
  isComment,
  isDeleted,
  ownBody,
  canModerate,
  attachments,
  isSaved,
  isSolution,
  canChooseSolution,
  isSolved,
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

  const solutionButton = canChooseSolution && (
    <SolutionButton
      postId={postId}
      replyId={id}
      isSolution={isSolution}
      isProminent={!isSolved}
      onChanged={() => focusMessage(id)}
    />
  );

  return (
    <article
      id={messageElementId(id)}
      tabIndex={-1}
      aria-label={`Mensaje de ${authorName}`}
      className="scroll-mt-6 rounded-md outline-ring outline-none focus-visible:outline-2 focus-visible:outline-offset-8"
    >
      {isSolution && (
        <p className="mb-3 flex items-center gap-1.5 text-sm font-medium text-status-solved">
          <CircleCheckIcon aria-hidden className="size-4 stroke-[1.75]" />
          Solución
        </p>
      )}
      {!isDeleted && header}
      <div className={cn(!isDeleted && (isComment ? "mt-1 pl-8.5" : "mt-3"))}>
        {isEditing ? (
          <ReplyForm
            label="Editar mensaje"
            submitLabel="Guardar"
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
          <div className="mt-2 -ml-2.5 flex flex-wrap items-center gap-1">
            {!isSolved && solutionButton}
            <Button
              variant="ghost"
              className="text-[0.8125rem] font-normal"
              onClick={() => setMode("replying")}
            >
              <MessageCircleIcon
                aria-hidden
                className="stroke-[1.75] text-muted-foreground"
              />
              Comentar
            </Button>
            {isSolved && solutionButton}
            {isSaved !== undefined && (
              <FavoriteButton
                target={{ reply_id: id }}
                isSaved={isSaved}
                size="icon"
                describedBy={messageElementId(id)}
              />
            )}
            {(ownBody !== null || canModerate) && (
              <MessageMenu
                id={id}
                authorName={authorName}
                isOwn={ownBody !== null}
                onEdit={() => setMode("editing")}
                onRemoved={() => focusMessage(id)}
              />
            )}
          </div>
        )}
        {!isDeleted && mode === "replying" && (
          <div className="mt-3">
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
          </div>
        )}
      </div>
    </article>
  );
}
