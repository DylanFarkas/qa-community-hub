"use server";

import { refresh } from "next/cache";
import {
  invalidInput,
  type ActionFailure,
  type ActionResult,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { z } from "@/lib/zod";

const FAILURE: ActionFailure = {
  ok: false,
  message: "No se pudo marcar. Recarga la página e inténtalo de nuevo.",
};

const idSchema = z.int().positive();

export async function markNotificationRead(
  notificationId: number,
): Promise<ActionResult> {
  const id = idSchema.safeParse(notificationId);
  if (!id.success) return invalidInput(id.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notification_read", {
    notification_id: id.data,
  });
  if (error) return FAILURE;

  refresh();
  return { ok: true, data: undefined };
}

/** Marca todas hasta esa, y no las que hayan llegado después. */
export async function markAllNotificationsRead(
  latestId: number,
): Promise<ActionResult> {
  const id = idSchema.safeParse(latestId);
  if (!id.success) return invalidInput(id.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_all_notifications_read", {
    up_to: id.data,
  });
  if (error) return FAILURE;

  refresh();
  return { ok: true, data: undefined };
}
