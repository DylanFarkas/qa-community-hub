import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { DeletePostButton } from "@/features/posts/components/delete-post-button";
import { POST_KIND_LABELS } from "@/features/posts/labels";
import { editPostPath } from "@/features/posts/paths";
import type { Post } from "@/features/posts/queries";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

export function PostArticle({
  post,
  isAuthor,
}: {
  post: Post;
  isAuthor: boolean;
}) {
  return (
    <article className="flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={post.kind === "question" ? "default" : "secondary"}>
            {POST_KIND_LABELS[post.kind]}
          </Badge>
          {post.category.name}
        </div>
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
      </header>

      <Markdown text={post.body} idPrefix={`post-${post.id}`} />

      {post.tags.length > 0 && (
        <ul aria-label="Etiquetas" className="flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Badge variant="outline">{tag}</Badge>
            </li>
          ))}
        </ul>
      )}

      {isAuthor && (
        <div className="flex gap-2 border-t pt-4">
          <Link
            href={editPostPath(post.id)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Editar
          </Link>
          <DeletePostButton postId={post.id} />
        </div>
      )}
    </article>
  );
}
