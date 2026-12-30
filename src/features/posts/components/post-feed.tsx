import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/empty-state";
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
  /** Quien consulta. */
  userId: string;
  order?: PostOrder;
  isFirstPage: boolean;
  /** Dirección de la página que sigue a ese cursor; sin él, la primera. */
  pathFor: (cursor: string | null) => string;
  /** Lo que se muestra si no hay ninguna. */
  empty: ReactNode;
};

/** Lista de publicaciones con los enlaces para pasar de página. */
export function PostFeed({
  page: { posts, nextCursor },
  userId,
  order = "newest",
  isFirstPage,
  pathFor,
  empty,
}: PostFeedProps) {
  const labels = PAGE_LABELS[order];
  const linkClass = cn(
    buttonVariants({ variant: "outline", size: "lg" }),
    "px-3.5",
  );

  return (
    <>
      {posts.length > 0 ? (
        <PostList posts={posts} now={new Date()} userId={userId} />
      ) : isFirstPage ? (
        empty
      ) : (
        <EmptyState title="No hay más publicaciones" />
      )}
      {(!isFirstPage || nextCursor) && (
        <nav
          aria-label="Páginas"
          className="flex flex-wrap justify-center gap-2"
        >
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
