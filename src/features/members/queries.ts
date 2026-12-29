import "server-only";
import { cache } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Member = {
  id: string;
  fullName: string;
  username: string;
  jobTitle: string | null;
  avatarPath: string | null;
  role: Database["public"]["Enums"]["user_role"];
  isActive: boolean;
  joinedAt: string;
};

/** Un integrante aprobado, aunque hoy esté inactivo; null si no existe. */
export const getMember = cache(
  async (username: string): Promise<Member | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, username, job_title, avatar_path, role, status, created_at",
      )
      .eq("username", username)
      .neq("status", "pending")
      .maybeSingle();
    if (error) throw new Error("No se pudo leer el perfil", { cause: error });

    return (
      data && {
        id: data.id,
        fullName: data.full_name,
        username: data.username,
        jobTitle: data.job_title,
        avatarPath: data.avatar_path,
        role: data.role,
        isActive: data.status === "active",
        joinedAt: data.created_at,
      }
    );
  },
);

/** Integrantes aprobados, por nombre, para elegir uno de una lista. */
export async function listMembers(): Promise<
  Pick<Member, "username" | "fullName">[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("username, full_name")
    .neq("status", "pending")
    .order("full_name");
  if (error) throw new Error("No se pudo leer el equipo", { cause: error });
  return data.map(({ username, full_name }) => ({
    username,
    fullName: full_name,
  }));
}
