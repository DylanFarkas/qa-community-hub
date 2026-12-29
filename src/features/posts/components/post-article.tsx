import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { buttonVariants } from "@/components/ui/button";
import { AttachmentList } from "@/features/attachments/components/attachment-list";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import { ModeratePostButton } from "@/features/moderation/components/moderate-post-button";
import { DeletePostButton } from "@/features/posts/components/delete-post-button";
import { DuplicateButton } from "@/features/posts/components/duplicate-button";
import {
  PostClassification,
  PostTags,
  WaitingTime,
} from "@/features/posts/components/post-meta";
import { editPostPath, postPath } from "@/features/posts/paths";
import type { Post } from "@/features/posts/queries";
import { messageElementId } from "@/features/replies/message-id";
import { formatDate } from "@/lib/format-date";
import type { MentionPath } from "@/lib/markdown-mentions";
import { cn } from "@/lib/utils";

export function PostArticle({
  post,
  isAuthor,
  isAdmin,
  hasReplies,
  isSaved,
  now,
  mentionPath,
}: {
  post: Post;
  isAuthor: boolean;
  /** Quien la está viendo es administrador. */
  isAdmin: boolean;
  /** Con respuestas, su autor ya no puede eliminarla. */
  hasReplies: boolean;
  isSaved: boolean;
  now: Date;
  mentionPath: MentionPath;
}) {
  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <PostClassification post={post} />
        <h1 className="text-2xl font-semibold tracking-tight break-words">
          {post.title}
        </h1>
        <div className="flex items-center gap-2">
          <MemberAvatar member={post.author} />
          <p className="text-sm text-muted-foreground">
            <MemberLink member={post.author} />
            {post.author.jobTitle && `, ${post.author.jobTitle}`} ·{" "}
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            {post.editedAt && (
              <>
                {" · Editada el "}
                <time dateTime={post.editedAt}>{formatDate(post.editedAt)}</time>
              </>
            )}
            <WaitingTime post={post} now={now} />
          </p>
        </div>
        {post.original && (
          <p className="rounded-lg bg-muted px-3 py-2 text-sm break-words">
            Esta pregunta ya se había hecho:{" "}
            <Link
              href={postPath(post.original.id)}
              className="font-medium underline underline-offset-3"
            >
              {post.original.title}
            </Link>
          </p>
        )}
        {post.solutionId && (
          <a
            href={`#${messageElementId(post.solutionId)}`}
            className="w-fit text-sm font-medium text-status-solved underline underline-offset-3"
          >
            Ver la solución
          </a>
        )}
      </header>

      <Markdown
        text={post.body}
        idPrefix={`post-${post.id}`}
        mentionPath={mentionPath}
      />

      <AttachmentList files={post.attachments} />

      <PostTags tags={post.tags} />

      <div className="-ml-2.5">
        <FavoriteButton target={{ post_id: post.id }} isSaved={isSaved} />
      </div>

      {isAuthor && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Link
            href={editPostPath(post.id)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Editar
          </Link>
          {hasReplies ? (
            <p className="text-sm text-muted-foreground">
              No puedes eliminarla porque ya tiene respuestas.
            </p>
          ) : (
            <DeletePostButton postId={post.id} />
          )}
        </div>
      )}
      {isAdmin && (!isAuthor || post.kind === "question") && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          {post.kind === "question" && (
            <DuplicateButton
              postId={post.id}
              isDuplicate={post.original !== null}
            />
          )}
          {!isAuthor && (
            <ModeratePostButton postId={post.id} hasReplies={hasReplies} />
          )}
        </div>
      )}
    </article>
  );
}
