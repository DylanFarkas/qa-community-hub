import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { TabsSkeleton } from "@/components/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { listMembers } from "@/features/members/queries";
import {
  ExplorePanel,
  ExplorePanelSkeleton,
} from "@/features/posts/components/explore-panel";
import { PostFeed } from "@/features/posts/components/post-feed";
import { PostFeedSkeleton } from "@/features/posts/components/post-feed-skeleton";
import { PostSearch } from "@/features/posts/components/post-search";
import { parseCursor } from "@/features/posts/cursor";
import { filterParams, parseFilters } from "@/features/posts/filters";
import { feedPath, NEW_POST_PATH } from "@/features/posts/paths";
import {
  getPendingQuestions,
  getTagName,
  listCategoriesToFilter,
  listPosts,
  listTopics,
  type PostPage,
} from "@/features/posts/queries";
import { cn } from "@/lib/utils";

type Props = PageProps<"/">;

export const metadata: Metadata = { title: "Publicaciones" };

export default function HomePage({ searchParams }: Props) {
  return (
    <div className="mx-auto grid max-w-180 items-start gap-5 @min-[861px]/page:max-w-none @min-[861px]/page:grid-cols-[minmax(0,1fr)_15.5rem] @min-[981px]/page:grid-cols-[minmax(0,1fr)_17.75rem] @min-[981px]/page:gap-8">
      <div className="flex min-w-0 flex-col gap-5">
        <h1 className="text-2xl font-semibold tracking-tight">Publicaciones</h1>
        <Suspense
          fallback={
            <>
              <div
                aria-hidden
                className="h-13 rounded-[14px] bg-card ring-1 ring-sidebar-border"
              />
              <TabsSkeleton widths={["w-16", "w-24", "w-32", "w-24"]} />
              <PostFeedSkeleton />
            </>
          }
        >
          <Feed searchParams={searchParams} />
        </Suspense>
      </div>
      {/* Solo si cabe al lado: en el móvil alejaría las publicaciones. */}
      <aside
        aria-label="Para explorar"
        className="sticky top-8 hidden @min-[861px]/page:block [@media(max-height:680px)]:static"
      >
        <Suspense fallback={<ExplorePanelSkeleton />}>
          <Explore />
        </Suspense>
      </aside>
    </div>
  );
}

async function Feed({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireActiveUser();
  const params = await searchParams;
  const cursor = parseCursor(params.cursor);
  const filters = parseFilters(params);
  const query = filterParams(filters);
  const isFiltered = Object.values(query).some((value) => value !== null);
  const [page, pending, categories, members, tagName] = await Promise.all([
    listPosts({ cursor, ...filters }),
    getPendingQuestions(),
    listCategoriesToFilter(),
    listMembers(),
    filters.tag ? getTagName(filters.tag) : null,
  ]);

  return (
    <PostSearch
      filters={filters}
      tagName={tagName}
      pendingCount={pending.count}
      categories={categories}
      members={members}
    >
      <p role="status" className="sr-only">
        {isFiltered && describeResults(page)}
      </p>
      <PostFeed
        page={page}
        userId={user.id}
        isFirstPage={!cursor}
        pathFor={(next) => feedPath(next, query)}
        empty={isFiltered ? <NoResults /> : <NoPosts />}
      />
    </PostSearch>
  );
}

async function Explore() {
  const user = await requireActiveUser();
  const [pending, topics] = await Promise.all([
    getPendingQuestions(),
    listTopics(),
  ]);
  return (
    <ExplorePanel
      pending={pending}
      topics={topics}
      now={new Date()}
      userId={user.id}
    />
  );
}

/** Para los lectores de pantalla, que no ven cambiar la lista. */
function describeResults({ posts, nextCursor }: PostPage): string {
  if (posts.length === 0) return "Sin resultados";
  if (nextCursor) return `Más de ${posts.length} publicaciones`;
  return posts.length === 1 ? "1 publicación" : `${posts.length} publicaciones`;
}

function NoResults() {
  return (
    <EmptyState
      title="Nada con esos criterios"
      description="Prueba con otra palabra o quita un filtro"
      action={
        <Link
          href={feedPath(null)}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "px-3.5",
          )}
        >
          Ver todo
        </Link>
      }
    />
  );
}

function NoPosts() {
  return (
    <EmptyState
      title="Todavía no hay publicaciones"
      description="Pregunta algo o comparte lo que aprendiste"
      action={
        <Link
          href={NEW_POST_PATH}
          className={cn(buttonVariants({ size: "lg" }), "px-3.5")}
        >
          Crear la primera
        </Link>
      }
    />
  );
}
