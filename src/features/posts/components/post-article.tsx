import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { buttonVariants } from "@/components/ui/button";
import { DeletePostButton } from "@/features/posts/components/delete-post-button";
import {
  PostClassification,
  PostTags,
} from "@/features/posts/components/post-meta";
import { editPostPath } from "@/features/posts/paths";
import type { Post } from "@/features/posts/queries";
import { messageElementId } from "@/features/replies/message-id";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

export function PostArticle({
  post,
  isAuthor,
  hasReplies,
}: {
  post: Post;
  isAuthor: boolean;
  /** Con respuestas, su autor ya no puede eliminarla. */
  hasReplies: boolean;
}) {
  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <PostClassification post={post} />
        <h1 className="text-2xl font-semibold tracking-tight break-words">
          {post.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {post.author.fullName}
          </span>
          {post.author.jobTitle && `, ${post.author.jobTitle}`} ·{" "}
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          {post.editedAt && (
            <>
              {" · Editada el "}
              <time dateTime={post.editedAt}>{formatDate(post.editedAt)}</time>
            </>
          )}
        </p>
        {post.solutionId && (
          <a
            href={`#${messageElementId(post.solutionId)}`}
            className="w-fit text-sm font-medium text-status-solved underline underline-offset-3"
          >
            Ver la solución
          </a>
        )}
      </header>

      <Markdown text={post.body} idPrefix={`post-${post.id}`} />

      <PostTags tags={post.tags} />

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
    </article>
  );
}
