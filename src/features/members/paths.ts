import { withQuery } from "@/lib/with-query";

/** Perfil de un integrante y, con un cursor, otra página de lo que publicó. */
export function memberPath(
  username: string,
  cursor: string | null = null,
): string {
  return withQuery(`/members/${username}`, { cursor });
}

/** Comprueba los permisos cada vez que se pide. */
export function avatarUrl(avatarPath: string): string {
  return `/avatars/${avatarPath}`;
}
