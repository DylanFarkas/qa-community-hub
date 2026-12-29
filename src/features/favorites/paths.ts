import { withQuery } from "@/lib/with-query";

export const FAVORITES_PATH = "/favorites";

/** Página de favoritos que sigue a ese; sin él, la primera. */
export function favoritesPath(before: number | null): string {
  return withQuery(FAVORITES_PATH, { before: before ? String(before) : null });
}
