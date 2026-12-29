export const SIGN_IN_PATH = "/ingresar";
export const SIGN_UP_PATH = "/registro";
export const ACCOUNT_STATUS_PATH = "/cuenta-pendiente";
export const CHANGE_PASSWORD_PATH = "/cambiar-contrasena";
export const HOME_PATH = "/";

const NEXT_PARAM = "volver";

/** Páginas que se ven sin haber iniciado sesión. */
function isPublicPath(pathname: string): boolean {
  return pathname === SIGN_IN_PATH || pathname === SIGN_UP_PATH;
}

/** Página de ingreso que, al terminar, vuelve a la dirección solicitada. */
export function signInPathFor(requested: string): string {
  if (requested === HOME_PATH) return SIGN_IN_PATH;
  return `${SIGN_IN_PATH}?${new URLSearchParams({ [NEXT_PARAM]: requested })}`;
}

/**
 * Dirección a la que volver después de ingresar. Solo acepta rutas de esta
 * aplicación: un enlace manipulado no puede llevar a otro sitio.
 */
export function returnPathFrom(search: string): string {
  const requested = new URLSearchParams(search).get(NEXT_PARAM);
  if (!requested?.startsWith("/")) return HOME_PATH;

  const base = "http://app.invalid";
  let url: URL;
  try {
    url = new URL(requested, base);
  } catch {
    return HOME_PATH;
  }
  if (url.origin !== base || isPublicPath(url.pathname)) return HOME_PATH;
  // Se devuelve la versión normalizada, la misma que se acaba de revisar.
  const path = url.pathname + url.search + url.hash;
  return path.startsWith("//") ? HOME_PATH : path;
}

/** A dónde enviar a quien abre una página que no le corresponde, si aplica. */
export function redirectForSession(
  { pathname, search }: { pathname: string; search: string },
  isSignedIn: boolean,
): string | null {
  if (isPublicPath(pathname)) return isSignedIn ? HOME_PATH : null;
  return isSignedIn ? null : signInPathFor(pathname + search);
}
