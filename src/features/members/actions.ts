"use server";

import { refresh } from "next/cache";
import { requireActiveUser } from "@/features/auth/session";
import { profileSchema, type ProfileValues } from "@/features/members/schemas";
import { invalidInput, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

/** Cambia el cargo de quien hace la petición. */
export async function updateProfile(
  values: ProfileValues,
): Promise<ActionResult> {
  const input = profileSchema.safeParse(values);
  if (!input.success) return invalidInput(input.error);

  const user = await requireActiveUser();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("profiles")
    .update({ job_title: input.data.jobTitle || null }, { count: "exact" })
    .eq("id", user.id);
  if (error || count !== 1) return { ok: false };

  refresh();
  return { ok: true, data: undefined };
}
