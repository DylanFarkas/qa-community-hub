import { HOME_PATH } from "@/features/auth/paths";
import type { PostOrder } from "@/features/posts/order";
import { withQuery } from "@/lib/with-query";

export const NEW_POST_PATH = "/posts/new";
export const PENDING_PATH = "/pending";

export function postPath(id: number): string {
  return `/posts/${id}`;
}

/** Id del formulario para responder, en la página de la publicación. */
export const ANSWER_FORM_ID = "answer";

/** La publicación, con el cursor en el campo para responder. */
export function answerPath(id: number): string {
  return `${postPath(id)}#${ANSWER_FORM_ID}`;
}

export function editPostPath(id: number): string {
  return `/posts/${id}/edit`;
}

/** Página del muro que sigue a ese cursor; sin él, la primera. */
export function feedPath(
  cursor: string | null,
  filters: Record<string, string | null> = {},
): string {
  return withQuery(HOME_PATH, { ...filters, cursor });
}

export function pendingPath(order: PostOrder, cursor: string | null): string {
  return withQuery(PENDING_PATH, {
    order: order === "newest" ? order : null,
    cursor,
  });
}

/** Identificador de la dirección, o null si no tiene la forma de uno. */
export function parsePostId(value: string): number | null {
  return /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}

/** Publicación a la que lleva un enlace pegado, o cuyo número se escribió. */
export function parsePostReference(text: string): number | null {
  const value = text.trim();
  const inPath = /\/posts\/(\d+)(?![^/?#])/.exec(value);
  return parsePostId(inPath ? inPath[1] : value);
}
