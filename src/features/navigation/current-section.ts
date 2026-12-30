import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { HOME_PATH } from "@/features/auth/paths";
import { FAVORITES_PATH } from "@/features/favorites/paths";
import { NOTIFICATIONS_PATH } from "@/features/notifications/paths";
import { NEW_POST_PATH, PENDING_PATH } from "@/features/posts/paths";

/** Entrada del menú a la que pertenece una página, o null si a ninguna. */
export function currentSection(pathname: string): string | null {
  if (pathname === NEW_POST_PATH) return null;
  if (pathname === HOME_PATH || pathname.startsWith("/posts/")) return HOME_PATH;
  // Toda la administración es una sola entrada.
  if (pathname.startsWith("/admin/")) return ACCOUNTS_PATH;
  return (
    [PENDING_PATH, NOTIFICATIONS_PATH, FAVORITES_PATH].find(
      (path) => path === pathname,
    ) ?? null
  );
}

/** Valor de aria-current: la página misma, u otra que está dentro de ella. */
export function ariaCurrent(
  href: string,
  pathname: string,
): "page" | "true" | undefined {
  if (currentSection(pathname) !== href) return undefined;
  return pathname === href ? "page" : "true";
}
