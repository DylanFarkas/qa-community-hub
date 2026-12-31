import "server-only";
import { createClient, type AuthError } from "@supabase/supabase-js";
import { after } from "next/server";
import { publicEnv } from "@/lib/env";

/**
 * Comprueba una contraseña sin tocar la sesión de quien hace la petición.
 * Supabase solo lo hace al cambiarla si se exige para todo el proyecto, y eso
 * incluiría a quien entra con una temporal.
 */
export async function checkPassword(
  email: string,
  password: string,
): Promise<AuthError | null> {
  const { auth } = createClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await auth.signInWithPassword({ email, password });
  // La sesión que se abre al comprobarla no se usa.
  if (!error) after(() => auth.signOut({ scope: "local" }));
  return error;
}
