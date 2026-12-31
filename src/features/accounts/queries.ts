import "server-only";
import { cache } from "react";
import { formatShortDate } from "@/lib/format-date";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type AccountSummary = {
  id: string;
  fullName: string;
  username: string;
  avatarPath: string | null;
  jobTitle: string | null;
  email: string;
  role: Database["public"]["Enums"]["user_role"];
  status: Database["public"]["Enums"]["user_status"];
  mustChangePassword: boolean;
  registeredOn: string;
};

/** Todas las cuentas, de la más reciente a la más antigua. Solo para admin. */
export async function listAccounts(): Promise<AccountSummary[]> {
  const supabase = await createClient();
  const [accounts, avatars] = await Promise.all([
    supabase.rpc("list_accounts"),
    supabase
      .from("profiles")
      .select("id, avatar_path")
      .not("avatar_path", "is", null),
  ]);
  const error = accounts.error ?? avatars.error;
  if (error) throw new Error("No se pudieron listar las cuentas", { cause: error });

  const avatarPaths = new Map(
    avatars.data?.map(({ id, avatar_path }) => [id, avatar_path]),
  );
  return (accounts.data ?? []).map((account) => ({
    id: account.id,
    fullName: account.full_name,
    username: account.username,
    avatarPath: avatarPaths.get(account.id) ?? null,
    jobTitle: account.job_title,
    email: account.email,
    role: account.role,
    status: account.status,
    mustChangePassword: account.must_change_password,
    registeredOn: formatShortDate(account.created_at, { withYear: true }),
  }));
}

/** Cuántas cuentas esperan aprobación. Solo un administrador las ve. */
export const countPendingAccounts = cache(async (): Promise<number> => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw new Error("No se pudieron contar las cuentas", { cause: error });
  return count ?? 0;
});
