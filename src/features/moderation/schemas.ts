import { z } from "@/lib/zod";

export const moderationSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Explica el motivo en al menos 5 caracteres.")
    .max(500, "Usa 500 caracteres como máximo."),
});

export type ModerationValues = z.input<typeof moderationSchema>;
