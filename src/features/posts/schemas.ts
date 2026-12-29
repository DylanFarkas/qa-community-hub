import { parsePostReference } from "@/features/posts/paths";
import { isValidTag, MAX_TAGS, parseTags } from "@/features/posts/tags";
import { markdownSchema } from "@/lib/markdown-schema";
import { z } from "@/lib/zod";

export const POST_KINDS = ["question", "contribution"] as const;
export type PostKind = (typeof POST_KINDS)[number];

const titleSchema = z
  .string()
  .overwrite((value) => value.replace(/\s+/g, " ").trim())
  .refine((value) => [...value].length >= 5 && /[\p{L}\p{N}]/u.test(value), {
    error: "Escribe un título de al menos 5 caracteres.",
    abort: true,
  })
  .max(150, "Usa 150 caracteres como máximo.");

const tagsSchema = z.string().check((ctx) => {
  const tags = parseTags(ctx.value);
  const invalid = tags.find((tag) => !isValidTag(tag));
  if (invalid) {
    ctx.issues.push({
      code: "custom",
      input: ctx.value,
      message: `"${invalid.slice(0, 40)}" no es válida: usa hasta 30 letras, números o . + # / _ -`,
    });
  } else if (tags.length > MAX_TAGS) {
    ctx.issues.push({
      code: "custom",
      input: ctx.value,
      message: `Usa ${MAX_TAGS} etiquetas como máximo.`,
    });
  }
});

/** Lo que se puede cambiar después de publicar. */
export const editPostSchema = z.object({
  title: titleSchema,
  body: markdownSchema({ max: 20_000, required: "Escribe el contenido." }),
  // El valor de una lista desplegable siempre es texto.
  categoryId: z.string().regex(/^[1-9]\d{0,14}$/, "Elige una categoría."),
  tags: tagsSchema,
});

export const createPostSchema = editPostSchema.extend({
  kind: z.enum(POST_KINDS, "Elige qué quieres publicar."),
});

export const duplicateSchema = z.object({
  original: z.string().refine((value) => parsePostReference(value) !== null, {
    error: "Pega el enlace de una publicación de esta aplicación.",
  }),
});

export type DuplicateValues = z.input<typeof duplicateSchema>;
export type EditPostValues = z.input<typeof editPostSchema>;
export type CreatePostValues = z.input<typeof createPostSchema>;
