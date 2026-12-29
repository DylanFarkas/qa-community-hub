import "server-only";
import { formatDate } from "@/lib/format-date";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type AccountSummary = {
  id: string;
  fullName: string;
  username: string;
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
  const { data, error } = await supabase.rpc("list_accounts");
  if (error) throw new Error("No se pudieron listar las cuentas", { cause: error });

  return data.map((account) => ({
    id: account.id,
    fullName: account.full_name,
    username: account.username,
    jobTitle: account.job_title,
    email: account.email,
    role: account.role,
    status: account.status,
    mustChangePassword: account.must_change_password,
    registeredOn: formatDate(account.created_at),
  }));
}

/** Cuántas cuentas esperan aprobación. Solo un administrador las ve. */
export async function countPendingAccounts(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw new Error("No se pudieron contar las cuentas", { cause: error });
  return count ?? 0;
}
