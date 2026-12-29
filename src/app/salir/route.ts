import { cookies } from "next/headers";
import { SIGN_IN_PATH } from "@/features/auth/paths";
import { createClient } from "@/lib/supabase/server";

/**
 * Cierra la sesión de este navegador. Se llama con un formulario normal para
 * que la página se cargue de nuevo y no quede contenido privado en memoria.
 */
export async function POST() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  // Si Supabase no responde, la sesión igual se borra de este navegador.
  if (error) {
    const cookieStore = await cookies();
    cookieStore
      .getAll()
      .filter(({ name }) => name.startsWith("sb-"))
      .forEach(({ name }) => cookieStore.delete(name));
  }

  return new Response(null, {
    status: 303,
    headers: { Location: SIGN_IN_PATH, "Cache-Control": "private, no-store" },
  });
}
