import { withQuery } from "@/lib/with-query";

export const NOTIFICATIONS_PATH = "/notifications";

/** Id del título de la notificación que se está leyendo. */
export const READING_TITLE_ID = "reading-title";

/** Qué parte de la bandeja se ve. */
export type InboxView = {
  onlyUnread: boolean;
  /** La página que sigue a esa notificación; null, la primera. */
  before: number | null;
};

/** La bandeja, con una notificación abierta si se indica cuál. */
export function notificationsPath(
  { onlyUnread, before }: InboxView,
  openId: number | null = null,
): string {
  return withQuery(NOTIFICATIONS_PATH, {
    filter: onlyUnread ? "unread" : null,
    before: before ? String(before) : null,
    id: openId ? String(openId) : null,
  });
}
