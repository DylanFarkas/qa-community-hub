import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cliente para Server Components, Server Actions y Route Handlers. Actúa con
 * los permisos del usuario que hizo la petición. Crear uno por petición.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // La librería lee la hora, y eso no se permite al precargar una página.
  await io();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Los Server Components no pueden escribir cookies. No hace falta:
            // el refresco de la sesión ocurre en src/proxy.ts.
          }
        },
      },
    },
  );
}
