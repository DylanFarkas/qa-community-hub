import { markdownSchema } from "@/lib/markdown-schema";
import { z } from "@/lib/zod";

export const replySchema = z.object({
  body: markdownSchema({ max: 10_000, required: "Escribe tu mensaje." }),
});

export type ReplyValues = z.input<typeof replySchema>;
