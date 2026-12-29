import { Markdown } from "@/components/markdown";
import { AnswerForm } from "@/features/replies/components/answer-form";
import { Message } from "@/features/replies/components/message";
import {
  buildThread,
  type Comment,
  type Reply,
} from "@/features/replies/thread";
import { formatDateTime } from "@/lib/format-date";

type ThreadProps = { postId: number; replies: Reply[]; userId: string };

export function Thread({ postId, replies, userId }: ThreadProps) {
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
              <ThreadMessage reply={answer} postId={postId} userId={userId} />
              {answer.comments.length > 0 && (
                <ol
                  aria-label={`Comentarios a la respuesta de ${answer.author.fullName}`}
                  className="flex flex-col gap-4 border-l-2 pl-4 sm:ml-4"
                >
                  {answer.comments.map((comment) => (
                    <li key={comment.id}>
                      <ThreadMessage
                        reply={comment}
                        postId={postId}
                        userId={userId}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
      <AnswerForm postId={postId} />
    </section>
  );
}

function ThreadMessage({
  reply,
  postId,
  userId,
}: {
  reply: Reply | Comment;
  postId: number;
  userId: string;
}) {
  const replyingTo = "replyingTo" in reply ? reply.replyingTo : null;

  return (
    <Message
      id={reply.id}
      postId={postId}
      authorName={reply.author.fullName}
      isDeleted={reply.body === null}
      ownBody={reply.author.id === userId ? reply.body : null}
      header={
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {reply.author.fullName}
          </span>
          {" · "}
          <time dateTime={reply.createdAt}>
            {formatDateTime(reply.createdAt)}
          </time>
          {reply.editedAt && reply.body !== null && " · Editado"}
          {replyingTo && (
            <>
              {" · En respuesta a "}
              <a
                href={`#reply-${replyingTo.id}`}
                className="underline underline-offset-3 hover:text-foreground"
              >
                {replyingTo.author.fullName}
              </a>
            </>
          )}
        </p>
      }
    >
      {reply.body === null ? (
        <p className="text-sm text-muted-foreground italic">
          {reply.parentId === null
            ? "Respuesta eliminada."
            : "Comentario eliminado."}
        </p>
      ) : (
        <Markdown text={reply.body} idPrefix={`message-${reply.id}`} />
      )}
    </Message>
  );
}
