import { NextResponse, type NextRequest } from "next/server";
import { redirectForSession } from "@/features/auth/paths";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Refresca la sesión y envía a ingresar a quien no la tiene. Es una comodidad,
 * no la protección: cada página, acción y tabla comprueba los permisos.
 */
export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await updateSession(request);

  const isNavigation = request.method === "GET" || request.method === "HEAD";
  const target = redirectForSession(request.nextUrl, isSignedIn);
  if (!isNavigation || !target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  redirect.headers.set("Cache-Control", "private, no-store");
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: [
    // Todo, excepto archivos estáticos e imágenes.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
