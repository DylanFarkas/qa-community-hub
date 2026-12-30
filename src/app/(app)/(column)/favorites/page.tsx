import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { FavoriteList } from "@/features/favorites/components/favorite-list";
import { favoritesPath } from "@/features/favorites/paths";
import { listFavorites } from "@/features/favorites/queries";
import { parsePostId } from "@/features/posts/paths";
import { cn } from "@/lib/utils";

type Props = PageProps<"/favorites">;

export const metadata: Metadata = { title: "Favoritos" };

export default function FavoritesPage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Favoritos</h1>
        <p className="text-muted-foreground">Solo tú ves lo que guardas.</p>
      </div>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <Favorites searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Favorites({ searchParams }: Pick<Props, "searchParams">) {
  await requireActiveUser();
  const { before: rawBefore } = await searchParams;
  const before = typeof rawBefore === "string" ? parsePostId(rawBefore) : null;
  const { favorites, nextBefore } = await listFavorites(before);
  const linkClass = cn(buttonVariants({ variant: "outline" }));

  return (
    <>
      {favorites.length > 0 ? (
        <FavoriteList favorites={favorites} now={new Date()} />
      ) : (
        <p className="text-muted-foreground">
          {before
            ? "No hay más favoritos."
            : "Todavía no has guardado nada. Usa “Guardar en favoritos” en una publicación o una respuesta."}
        </p>
      )}
      {(before || nextBefore) && (
        <nav aria-label="Páginas" className="flex flex-wrap gap-2">
          {before && (
            <Link href={favoritesPath(null)} className={linkClass}>
              Volver al principio
            </Link>
          )}
          {nextBefore && (
            <Link href={favoritesPath(nextBefore)} className={linkClass}>
              Ver más
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
