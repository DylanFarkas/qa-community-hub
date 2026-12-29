import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireActiveUser } from "@/features/auth/session";
import { PostList } from "@/features/posts/components/post-list";
import { parseCursor } from "@/features/posts/cursor";
import { feedPath, NEW_POST_PATH } from "@/features/posts/paths";
import { listPosts } from "@/features/posts/queries";
import { cn } from "@/lib/utils";

type Props = PageProps<"/">;

export const metadata: Metadata = { title: "Publicaciones" };

export default function HomePage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Publicaciones</h1>
        <Link
          href={NEW_POST_PATH}
          className={cn(buttonVariants({ size: "lg" }))}
        >
          Nueva publicación
        </Link>
      </div>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Feed({ searchParams }: Pick<Props, "searchParams">) {
  await requireActiveUser();
  const before = parseCursor((await searchParams).before);
  const { posts, nextCursor } = await listPosts(before);

  return (
    <>
      {posts.length > 0 ? (
        <PostList posts={posts} />
      ) : (
        <p className="text-muted-foreground">
          {before
            ? "No hay publicaciones más antiguas."
            : "Todavía no hay publicaciones. Comparte la primera."}
        </p>
      )}
      {(before || nextCursor) && (
        <nav aria-label="Páginas" className="flex flex-wrap gap-2">
          {before && (
            <Link
              href={HOME_PATH}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Volver a las más recientes
            </Link>
          )}
          {nextCursor && (
            <Link
              href={feedPath(nextCursor)}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Ver más antiguas
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
