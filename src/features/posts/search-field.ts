/** Id del buscador del muro; un enlace a "/#search" deja el cursor en él. */
export const POST_SEARCH_ID = "search";

/** Pone el cursor en el buscador, si está en la página. */
export function focusPostSearch(): boolean {
  const input = document
    .getElementById(POST_SEARCH_ID)
    ?.querySelector<HTMLInputElement>("input[type=search]");
  input?.focus();
  return Boolean(input);
}
