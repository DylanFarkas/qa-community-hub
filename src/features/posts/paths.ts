export const NEW_POST_PATH = "/posts/new";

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
