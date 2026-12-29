import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { listMembers } from "@/features/members/queries";
import { PostFeed } from "@/features/posts/components/post-feed";
import { PostSearch } from "@/features/posts/components/post-search";
import { parseCursor } from "@/features/posts/cursor";
import { filterParams, parseFilters } from "@/features/posts/filters";
import { feedPath, NEW_POST_PATH } from "@/features/posts/paths";
import { listCategoriesToFilter, listPosts } from "@/features/posts/queries";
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
  const params = await searchParams;
  const cursor = parseCursor(params.cursor);
  const filters = parseFilters(params);
  const query = filterParams(filters);
  const isFiltered = Object.values(query).some((value) => value !== null);
  const [page, categories, members] = await Promise.all([
    listPosts({ cursor, ...filters }),
    listCategoriesToFilter(),
    listMembers(),
  ]);

  return (
    <>
      <PostSearch
        // Al cambiar la dirección, los campos muestran lo que hay en ella.
        key={feedPath(null, query)}
        filters={filters}
        categories={categories}
        members={members}
      />
      {isFiltered && (
        <Link
          href={feedPath(null)}
          className="w-fit text-sm underline underline-offset-3"
        >
          Quitar la búsqueda y los filtros
        </Link>
      )}
      <PostFeed
        page={page}
        isFirstPage={!cursor}
        pathFor={(next) => feedPath(next, query)}
        emptyMessage={
          isFiltered
            ? "No encontramos publicaciones con esos criterios."
            : "Todavía no hay publicaciones. Comparte la primera."
        }
      />
    </>
  );
}
