import { Markdown } from "@/components/markdown";
import { AttachmentList } from "@/features/attachments/components/attachment-list";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import type { Post } from "@/features/posts/queries";
import { AnswerForm } from "@/features/replies/components/answer-form";
import { FocusLinkedMessage } from "@/features/replies/components/focus-linked-message";
import { Message } from "@/features/replies/components/message";
import { messageElementId } from "@/features/replies/message-id";
import {
  buildThread,
  type Comment,
  type Reply,
} from "@/features/replies/thread";
import { formatDateTime } from "@/lib/format-date";
import type { MentionPath } from "@/lib/markdown-mentions";

type ThreadProps = {
  post: Pick<Post, "id" | "kind" | "author" | "solutionId">;
  replies: Reply[];
  /** Las que guardó en favoritos quien lo está viendo. */
  savedReplyIds: Set<number | null>;
  userId: string;
  isAdmin: boolean;
  mentionPath: MentionPath;
};

export function Thread({
  post,
  replies,
  savedReplyIds,
  userId,
  isAdmin,
  mentionPath,
}: ThreadProps) {
  const answers = buildThread(replies);
  const count = answers.filter(({ body }) => body !== null).length;

  return (
    <section
      aria-labelledby="thread-title"
      className="mt-8 flex flex-col gap-6 border-t pt-6"
    >
      <h2 id="thread-title" className="text-lg font-semibold">
        {count === 0
          ? "Sin respuestas todavía"
          : `${count} ${count === 1 ? "respuesta" : "respuestas"}`}
      </h2>
      {answers.length > 0 && (
        <ol aria-label="Respuestas" className="flex flex-col gap-6">
          {answers.map((answer) => (
            <li key={answer.id} className="flex flex-col gap-4 border-b pb-6">
              <ThreadMessage
                reply={answer}
                post={post}
                userId={userId}
                isAdmin={isAdmin}
                mentionPath={mentionPath}
                isSaved={savedReplyIds.has(answer.id)}
              />
              {answer.comments.length > 0 && (
                <ol
                  aria-label={`Comentarios a la respuesta de ${answer.author.fullName}`}
                  className="flex flex-col gap-4 border-l-2 pl-4 sm:ml-4"
                >
                  {answer.comments.map((comment) => (
                    <li key={comment.id}>
                      <ThreadMessage
                        reply={comment}
                        post={post}
                        userId={userId}
                        isAdmin={isAdmin}
                        mentionPath={mentionPath}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
      <AnswerForm postId={post.id} />
      <FocusLinkedMessage />
    </section>
  );
}

function deletionNotice({ parentId, isModerated }: Reply): string {
  if (parentId === null) {
    return isModerated
      ? "Respuesta retirada por un administrador."
      : "Respuesta eliminada.";
  }
  return isModerated
    ? "Comentario retirado por un administrador."
    : "Comentario eliminado.";
}

function ThreadMessage({
  reply,
  post,
  userId,
  isAdmin,
  mentionPath,
  isSaved,
}: Pick<
  ThreadProps,
  "post" | "userId" | "isAdmin" | "mentionPath"
> & {
  reply: Reply | Comment;
  /** Solo en las respuestas: los comentarios no se guardan. */
  isSaved?: boolean;
}) {
  const replyingTo = "replyingTo" in reply ? reply.replyingTo : null;

  return (
    <Message
      id={reply.id}
      postId={post.id}
      authorName={reply.author.fullName}
      isDeleted={reply.body === null}
      ownBody={reply.author.id === userId ? reply.body : null}
      canModerate={isAdmin && reply.author.id !== userId}
      attachments={reply.attachments}
      isSaved={isSaved}
      isSolution={reply.id === post.solutionId}
      canChooseSolution={
        post.kind === "question" &&
        post.author.id === userId &&
        reply.parentId === null
      }
      header={
        <div className="flex items-center gap-2">
          <MemberAvatar member={reply.author} />
          <p className="text-sm text-muted-foreground">
            <MemberLink member={reply.author} />
            {" · "}
            <time dateTime={reply.createdAt}>
              {formatDateTime(reply.createdAt)}
            </time>
            {reply.editedAt && reply.body !== null && " · Editado"}
            {replyingTo && (
              <>
                {" · En respuesta a "}
                <a
                  href={`#${messageElementId(replyingTo.id)}`}
                  className="underline underline-offset-3 hover:text-foreground"
                >
                  {replyingTo.author.fullName}
                </a>
              </>
            )}
          </p>
        </div>
      }
    >
      {reply.body === null ? (
        <p className="text-sm text-muted-foreground italic">
          {deletionNotice(reply)}
        </p>
      ) : (
        <>
          <Markdown
            text={reply.body}
            idPrefix={`message-${reply.id}`}
            mentionPath={mentionPath}
          />
          <AttachmentList files={reply.attachments} />
        </>
      )}
    </Message>
  );
}
