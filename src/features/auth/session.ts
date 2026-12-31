import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import {
  ACCOUNT_STATUS_PATH,
  CHANGE_PASSWORD_PATH,
  SIGN_IN_PATH,
} from "@/features/auth/paths";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Account = {
  id: string;
  email: string;
  fullName: string;
  username: string;
  role: Database["public"]["Enums"]["user_role"];
  status: Database["public"]["Enums"]["user_status"];
  mustChangePassword: boolean;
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
  const { data, error } = await supabase.rpc("my_account").maybeSingle();
  if (error) throw new Error("No se pudo consultar la cuenta", { cause: error });
  if (!data) return null;

  return {
    id: data.id,
    email: session.claims.email ?? "",
    fullName: data.full_name,
    username: data.username,
    role: data.role,
    status: data.status,
    mustChangePassword: data.must_change_password,
  };
});

/** Cuenta activa de quien hizo la petición. Usar en toda página privada. */
export async function requireActiveUser(): Promise<Account> {
  const account = await requireAccount();
  if (account?.status !== "active") redirect(ACCOUNT_STATUS_PATH);
  if (account.mustChangePassword) redirect(CHANGE_PASSWORD_PATH);
  return account;
}

/** Para las páginas de administración, que a los demás les parecen no existir. */
export async function requireAdmin(): Promise<Account> {
  const account = await requireActiveUser();
  if (account.role !== "admin") notFound();
  return account;
}
