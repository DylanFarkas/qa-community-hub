import { singleLine } from "@/lib/single-line";
import { z } from "@/lib/zod";

export const categorySchema = z.object({
  name: z
    .string()
    .overwrite(singleLine)
    .min(2, "Escribe un nombre de al menos 2 caracteres.")
    .max(50, "Usa 50 caracteres como máximo."),
});

export type CategoryValues = z.input<typeof categorySchema>;
