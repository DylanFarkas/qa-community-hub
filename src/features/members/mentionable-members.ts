import type { MentionableMember } from "@/features/members/mention-query";
import { createClient } from "@/lib/supabase/client";

/**
 * A quién se puede avisar con una mención: las cuentas activas, menos la
 * propia. Se consulta desde el navegador, con las reglas de acceso.
 */
export async function loadMentionableMembers(): Promise<MentionableMember[]> {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select("username, full_name, avatar_path")
    .eq("status", "active")
    .neq("id", auth.session.user.id)
    .order("full_name");
  if (error) throw new Error("No se pudo leer el equipo", { cause: error });
  return data.map(({ username, full_name, avatar_path }) => ({
    username,
    fullName: full_name,
    avatarPath: avatar_path,
  }));
}
