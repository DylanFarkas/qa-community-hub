import { withQuery } from "@/lib/with-query";

export const FAVORITES_PATH = "/favorites";

/** Página de favoritos, desde la 1. */
export function favoritesPath(page = 1): string {
  return withQuery(FAVORITES_PATH, { page: page > 1 ? String(page) : null });
}

/** Id de la sección de un tema. */
export function themeElementId(categoryId: number): string {
  return `theme-${categoryId}`;
}
