import { withQuery } from "@/lib/with-query";

/** Perfil de un integrante y, con un cursor, otra página de lo que publicó. */
export function memberPath(
  username: string,
  cursor: string | null = null,
): string {
  return withQuery(`/members/${username}`, { cursor });
}
