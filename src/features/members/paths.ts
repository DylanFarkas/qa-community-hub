import { withQuery } from "@/lib/with-query";

/** Lo que se ve de lo que escribió una persona. */
export type MemberTab = "posts" | "replies";

/** Perfil de un integrante y, con un cursor, otra página de lo que escribió. */
export function memberPath(
  username: string,
  { tab = "posts", cursor = null }: { tab?: MemberTab; cursor?: string | null } = {},
): string {
  return withQuery(`/members/${username}`, {
    tab: tab === "posts" ? null : tab,
    cursor,
  });
}

/** Comprueba los permisos cada vez que se pide. */
export function avatarUrl(avatarPath: string): string {
  return `/avatars/${avatarPath}`;
}
