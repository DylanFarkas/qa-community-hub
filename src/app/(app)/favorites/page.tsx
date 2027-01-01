import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Loading, WritingSkeleton } from "@/components/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { HOME_PATH } from "@/features/auth/paths";
import { requireActiveUser } from "@/features/auth/session";
import { Notebook, NotebookSheet } from "@/features/favorites/components/notebook";
import { favoritesPath } from "@/features/favorites/paths";
import { listFavorites } from "@/features/favorites/queries";
import { getMentionPath } from "@/features/members/queries";
import { parsePostId } from "@/features/posts/paths";
import { cn } from "@/lib/utils";

type Props = PageProps<"/favorites">;

export const metadata: Metadata = { title: "Favoritos" };

export default function FavoritesPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <NotebookSheet>
          <Loading className="divide-y divide-sidebar-border pt-16">
            <WritingSkeleton />
            <WritingSkeleton />
            <WritingSkeleton />
          </Loading>
        </NotebookSheet>
      }
    >
      <Favorites searchParams={searchParams} />
    </Suspense>
  );
}

async function Favorites({ searchParams }: Pick<Props, "searchParams">) {
  await requireActiveUser();
  const { page: rawPage } = await searchParams;
  const page = (typeof rawPage === "string" && parsePostId(rawPage)) || 1;
  const [favorites, mentionPath] = await Promise.all([
    listFavorites(page),
    getMentionPath(),
  ]);
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  if (favorites.index.length === 0) {
    return (
      <NotebookSheet>
        <EmptyState
          title="Todavía no has guardado nada"
          description="Guarda una publicación o una respuesta para encontrarla rápido"
          action={
            <Link href={HOME_PATH} className={linkClass}>
              Ver publicaciones
            </Link>
          }
        />
      </NotebookSheet>
    );
  }
  return (
    <Notebook
      // Lo que se quitó en una página no cuenta en las demás.
      key={page}
      favorites={favorites}
      page={page}
      now={new Date()}
      mentionPath={mentionPath}
    >
      {favorites.sections.length === 0 && (
        <EmptyState title="No hay más favoritos" />
      )}
      {(page > 1 || favorites.hasNext) && (
        <nav aria-label="Páginas" className="mt-6 flex flex-wrap gap-2">
          {page > 1 && (
            <Link href={favoritesPath()} className={linkClass}>
              Volver al principio
            </Link>
          )}
          {favorites.hasNext && (
            <Link href={favoritesPath(page + 1)} className={linkClass}>
              Ver más
            </Link>
          )}
        </nav>
      )}
    </Notebook>
  );
}
