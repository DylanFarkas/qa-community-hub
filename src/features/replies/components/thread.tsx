import { CheckIcon } from "lucide-react";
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
import { formatWhen } from "@/lib/format-elapsed";
import type { MentionPath } from "@/lib/markdown-mentions";

type ThreadProps = {
  post: Pick<Post, "id" | "kind" | "status" | "author" | "solutionId">;
  replies: Reply[];
  /** Las que guardó en favoritos quien lo está viendo. */
  savedReplyIds: Set<number | null>;
  userId: string;
  isAdmin: boolean;
  now: Date;
  mentionPath: MentionPath;
};

export function Thread({
  post,
  replies,
  savedReplyIds,
  ...viewer
}: ThreadProps) {
  const answers = buildThread(replies, post.solutionId);
  const count = answers.filter(({ body }) => body !== null).length;

  return (
    <section aria-labelledby="thread-title" className="mt-10 border-t pt-6">
      <h2 id="thread-title" className="text-lg/6 font-semibold">
        {count === 0
          ? "Sin respuestas todavía"
          : `${count} ${count === 1 ? "respuesta" : "respuestas"}`}
      </h2>
      {answers.length > 0 && (
        <ol aria-label="Respuestas" className="mt-2 divide-y">
          {answers.map((answer) => (
            <li key={answer.id} className="py-5">
              <ThreadMessage
                reply={answer}
                post={post}
                isSaved={savedReplyIds.has(answer.id)}
                {...viewer}
              />
              {answer.comments.length > 0 && (
                <ol
                  aria-label={`Comentarios a la respuesta de ${answer.author.fullName}`}
                  className="mt-4 flex flex-col gap-4 border-l-2 pl-5"
                >
                  {answer.comments.map((comment) => (
                    <li key={comment.id}>
                      <ThreadMessage
                        reply={comment}
                        isComment
                        post={post}
                        {...viewer}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
      <AnswerForm postId={post.id} startsOpen={post.status === "pending"} />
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

type ThreadMessageProps = Omit<ThreadProps, "replies" | "savedReplyIds"> & {
  reply: Reply | Comment;
  isComment?: boolean;
  /** Solo en las respuestas: los comentarios no se guardan. */
  isSaved?: boolean;
};

function ThreadMessage({
  reply,
  isComment = false,
  post,
  userId,
  isAdmin,
  now,
  mentionPath,
  isSaved,
}: ThreadMessageProps) {
  const isSolution = reply.id === post.solutionId;

  return (
    <Message
      id={reply.id}
      postId={post.id}
      authorName={reply.author.fullName}
      isComment={isComment}
      isDeleted={reply.body === null}
      ownBody={reply.author.id === userId ? reply.body : null}
      canModerate={isAdmin && reply.author.id !== userId}
      attachments={reply.attachments}
      isSaved={isSaved}
      isSolution={isSolution}
      canChooseSolution={
        post.kind === "question" && post.author.id === userId && !isComment
      }
      isSolved={post.solutionId !== null}
      header={
        isComment ? (
          <CommentHeader reply={reply} now={now} />
        ) : (
          <AnswerHeader reply={reply} now={now} isSolution={isSolution} />
        )
      }
    >
      {reply.body === null ? (
        <p className="text-sm text-muted-foreground">{deletionNotice(reply)}</p>
      ) : (
        <div className="text-[0.9375rem]">
          <Markdown
            text={reply.body}
            idPrefix={`message-${reply.id}`}
            headingLevel={3}
            mentionPath={mentionPath}
          />
          <AttachmentList files={reply.attachments} />
        </div>
      )}
    </Message>
  );
}

type HeaderProps = { reply: Reply | Comment; now: Date };

function AnswerHeader({
  reply,
  now,
  isSolution,
}: HeaderProps & { isSolution: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative shrink-0">
        <MemberAvatar member={reply.author} className="size-9 text-[0.8125rem]" />
        {isSolution && (
          <span
            aria-hidden
            className="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full bg-status-solved text-card ring-2 ring-card"
          >
            <CheckIcon className="size-3 stroke-3" />
          </span>
        )}
      </span>
      <div className="min-w-0 text-[0.8125rem]/[1.125rem] text-muted-foreground">
        <p className="truncate text-sm/[18px]">
          <MemberLink member={reply.author} />
        </p>
        <p>
          <WrittenAt reply={reply} now={now} />
        </p>
      </div>
    </div>
  );
}

function CommentHeader({ reply, now }: HeaderProps) {
  const replyingTo = "replyingTo" in reply ? reply.replyingTo : null;

  return (
    <div className="flex items-start gap-2.5">
      <MemberAvatar member={reply.author} className="size-6 text-[0.625rem]" />
      <p className="min-w-0 text-[0.8125rem]/6 text-muted-foreground">
        <span className="mr-1.5 text-sm">
          <MemberLink member={reply.author} />
        </span>
        <WrittenAt reply={reply} now={now} />
        {replyingTo && (
          <>
            {" · "}
            <span className="sr-only">En respuesta </span>
            <a
              href={`#${messageElementId(replyingTo.id)}`}
              className="underline underline-offset-3 hover:text-foreground"
            >
              a {replyingTo.author.fullName}
            </a>
          </>
        )}
      </p>
    </div>
  );
}

function WrittenAt({ reply, now }: HeaderProps) {
  return (
    <>
      <time dateTime={reply.createdAt} title={formatDateTime(reply.createdAt)}>
        {formatWhen(reply.createdAt, now)}
      </time>
      {reply.editedAt && " · Editado"}
    </>
  );
}
