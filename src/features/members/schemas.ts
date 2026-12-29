import { singleLine } from "@/lib/single-line";
import { z } from "@/lib/zod";

export const profileSchema = z.object({
  jobTitle: z
    .string()
    .overwrite(singleLine)
    .refine((value) => value === "" || [...value].length >= 2, {
      error: "Usa al menos 2 caracteres o déjalo vacío.",
      abort: true,
    })
    .max(80, "Usa 80 caracteres como máximo."),
});

export type ProfileValues = z.input<typeof profileSchema>;
