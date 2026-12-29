import { withQuery } from "@/lib/with-query";

export const MODERATION_PATH = "/admin/moderation";

/** Página del historial que sigue a esa; sin ella, la primera. */
export function moderationPath(before: number | null): string {
  return withQuery(MODERATION_PATH, {
    before: before ? String(before) : null,
  });
}
