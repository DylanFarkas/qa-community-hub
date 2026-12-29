import { z } from "@/lib/zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url("Falta la URL del proyecto de Supabase."),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string("Falta la clave publicable de Supabase.")
    .startsWith("sb_publishable_", "Debe ser la clave publicable de Supabase."),
});

/** Falla al arrancar, con un mensaje claro, si la configuración no es válida. */
export function parsePublicEnv(values: unknown) {
  const result = publicEnvSchema.safeParse(values);
  if (!result.success) {
    throw new Error(
      `Variables de entorno no válidas (ver .env.example):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

// Next.js reemplaza estas variables al compilar, así que hay que nombrarlas
// una por una; process.env no se puede pasar completo.
export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
