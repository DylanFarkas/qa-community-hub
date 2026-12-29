import { HOME_PATH } from "@/features/auth/paths";

export const NEW_POST_PATH = "/posts/new";

/** Página del muro que empieza después de ese cursor. */
export function feedPath(before: string): string {
  return `${HOME_PATH}?${new URLSearchParams({ before })}`;
}

export function postPath(id: number): string {
  return `/posts/${id}`;
}

export function editPostPath(id: number): string {
  return `/posts/${id}/edit`;
}

/** Identificador de la dirección, o null si no tiene la forma de uno. */
export function parsePostId(value: string): number | null {
  return /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}
