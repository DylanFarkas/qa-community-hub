import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  ACCOUNT_STATUS_PATH,
  SIGN_IN_PATH,
} from "@/features/auth/paths";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Account = {
  id: string;
  fullName: string;
  username: string;
  role: Database["public"]["Enums"]["user_role"];
  status: Database["public"]["Enums"]["user_status"];
};

/**
 * Cuenta de quien hizo la petición, o null si tiene sesión pero ya no tiene
 * perfil. Sin sesión, envía a ingresar. Se consulta una vez por petición.
 */
export const requireAccount = cache(async (): Promise<Account | null> => {
  const supabase = await createClient();
  // getClaims verifica la firma del token; getSession no lo hace.
  const { data: session } = await supabase.auth.getClaims();
  if (!session) redirect(SIGN_IN_PATH);

  // El rol y el estado se leen de la tabla y no del token, para que un cambio
  // tenga efecto de inmediato.
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, username, role, status")
    .eq("id", session.claims.sub)
    .maybeSingle();
  if (error) throw new Error("No se pudo consultar la cuenta", { cause: error });
  if (!profile) return null;

  const { full_name: fullName, ...rest } = profile;
  return { ...rest, fullName };
});

/** Cuenta activa de quien hizo la petición. Usar en toda página privada. */
export async function requireActiveUser(): Promise<Account> {
  const account = await requireAccount();
  if (account?.status !== "active") redirect(ACCOUNT_STATUS_PATH);
  return account;
}
