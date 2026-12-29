import { Badge } from "@/components/ui/badge";
import { POST_KIND_LABELS } from "@/features/posts/labels";
import type { PostSummary } from "@/features/posts/queries";

export function PostKindAndCategory({
  post,
}: {
  post: Pick<PostSummary, "kind" | "category">;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Badge variant={post.kind === "question" ? "default" : "secondary"}>
        {POST_KIND_LABELS[post.kind]}
      </Badge>
      {post.category.name}
    </div>
  );
}

export function PostTags({ tags }: Pick<PostSummary, "tags">) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Etiquetas" className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="outline">{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}
