import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PostList } from "@/features/posts/components/post-list";
import type { PostOrder } from "@/features/posts/order";
import type { PostPage } from "@/features/posts/queries";
import { cn } from "@/lib/utils";

const PAGE_LABELS: Record<PostOrder, { first: string; next: string }> = {
  newest: { first: "Volver a las más recientes", next: "Ver más antiguas" },
  oldest: { first: "Volver a las más antiguas", next: "Ver más recientes" },
};

type PostFeedProps = {
  page: PostPage;
  order?: PostOrder;
  isFirstPage: boolean;
  /** Dirección de la página que sigue a ese cursor; sin él, la primera. */
  pathFor: (cursor: string | null) => string;
  emptyMessage: string;
};

/** Lista de publicaciones con los enlaces para pasar de página. */
export function PostFeed({
  page: { posts, nextCursor },
  order = "newest",
  isFirstPage,
  pathFor,
  emptyMessage,
}: PostFeedProps) {
  const labels = PAGE_LABELS[order];
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  return (
    <>
      {posts.length > 0 ? (
        <PostList posts={posts} now={new Date()} />
      ) : (
        <p className="text-muted-foreground">
          {isFirstPage ? emptyMessage : "No hay más publicaciones."}
        </p>
      )}
      {(!isFirstPage || nextCursor) && (
        <nav aria-label="Páginas" className="flex flex-wrap gap-2">
          {!isFirstPage && (
            <Link href={pathFor(null)} className={linkClass}>
              {labels.first}
            </Link>
          )}
          {nextCursor && (
            <Link href={pathFor(nextCursor)} className={linkClass}>
              {labels.next}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
