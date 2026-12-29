import { withQuery } from "@/lib/with-query";

export const NOTIFICATIONS_PATH = "/notifications";

/** Página de notificaciones que sigue a esa; sin ella, la primera. */
export function notificationsPath(before: number | null): string {
  return withQuery(NOTIFICATIONS_PATH, {
    before: before ? String(before) : null,
  });
}
