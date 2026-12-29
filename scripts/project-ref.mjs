/** Identificador del proyecto de Supabase configurado en .env.local. */
export function getProjectRef() {
  process.loadEnvFile(".env.local");
  const { hostname } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const ref = hostname.match(/^([a-z]{20})\.supabase\.co$/)?.[1];
  if (!ref) throw new Error(`No es un proyecto de Supabase: ${hostname}`);
  return ref;
}
