"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { STORAGE_PATH } from "@/features/attachments/files";
import { requireActiveUser } from "@/features/auth/session";
import { profileSchema, type ProfileValues } from "@/features/members/schemas";
import { invalidInput, type ActionResult } from "@/lib/action-result";
import { removeUnusedFiles } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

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

const avatarSchema = z.string().regex(STORAGE_PATH).nullable();

/** Cambia la fotografía por una ya subida; con null, la quita. */
export async function setAvatar(path: string | null): Promise<ActionResult> {
  const input = avatarSchema.safeParse(path);
  if (!input.success) return { ok: false };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_avatar", {
    path: input.data ?? undefined,
  });
  if (error) return { ok: false };

  after(removeUnusedFiles);
  refresh();
  return { ok: true, data: undefined };
}
