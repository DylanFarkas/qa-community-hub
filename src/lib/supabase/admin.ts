import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cliente con la clave secreta: omite todas las reglas de acceso. Usarlo solo
 * para lo que Supabase no permite de otra forma, y siempre después de que la
 * base de datos haya comprobado los permisos de quien hace la petición.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey?.startsWith("sb_secret_")) {
    throw new Error("Falta SUPABASE_SECRET_KEY (ver .env.example)");
  }
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
