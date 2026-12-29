"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { AttachmentsField } from "@/features/attachments/components/attachments-field";
import { useAttachments } from "@/features/attachments/components/use-attachments";
import { MentionTextareaField } from "@/features/members/components/mention-textarea-field";
import { createPost, updatePost } from "@/features/posts/actions";
import { postPath } from "@/features/posts/paths";
import type { Category, Post } from "@/features/posts/queries";
import {
  createPostSchema,
  type CreatePostValues,
  type PostKind,
} from "@/features/posts/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";

const KIND_OPTIONS: { value: PostKind; label: string; description: string }[] =
  [
    {
      value: "question",
      label: "Pregunta",
      description: "Necesitas ayuda y esperas una respuesta.",
    },
    {
      value: "contribution",
      label: "Aporte",
      description: "Compartes algo que aprendiste o que funciona.",
    },
  ];

const FIELDS = ["kind", "title", "body", "categoryId", "tags"] as const;

type PostFormProps = { categories: Category[]; post?: Post };

export function CreatePostForm({ categories }: { categories: Category[] }) {
  return <PostForm categories={categories} />;
}

/** Al entrar de nuevo a editar, parte de lo guardado y no de un intento viejo. */
export function EditPostForm(props: Required<PostFormProps>) {
  const { bfcacheId } = useRouter();
  return <PostForm key={bfcacheId} {...props} />;
}

function PostForm({ categories, post }: PostFormProps) {
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const { register, handleSubmit, setError, reset, formState } =
    useForm<CreatePostValues>({
      resolver: zodResolver(createPostSchema),
      defaultValues: {
        kind: post?.kind ?? "question",
        title: post?.title ?? "",
        body: post?.body ?? "",
        categoryId: post ? String(post.category.id) : "",
        tags: post?.tags.join(", ") ?? "",
      },
    });
  const { errors, isSubmitting } = formState;
  const attachments = useAttachments(post?.attachments);
  const isBusy = isSubmitting || isNavigating;

  const onSubmit = handleSubmit(async (values) => {
    const files = await attachments.upload();
    if (!files) return;
    const result = await submitAction<{ id: number } | void>(() =>
      post ? updatePost(post.id, values, files) : createPost(values, files),
    );
    if (!result.ok) {
      applyActionErrors(setError, result, FIELDS);
      return;
    }
    const id = post?.id ?? result.data?.id;
    startNavigation(() => {
      // Next.js conserva esta página: sin esto, la próxima publicación
      // empezaría con el texto de la anterior.
      if (!post) {
        reset();
        attachments.reset();
      }
      if (id) router.replace(postPath(id));
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      onPaste={attachments.onPaste}
      noValidate
    >
      <FieldGroup>
        <p className="rounded-lg border border-status-pending/40 bg-status-pending/10 px-3 py-2 text-sm">
          No incluyas datos de clientes, credenciales ni información de sistemas
          internos del banco.
        </p>
        {!post && (
          <FieldSet>
            <FieldLegend variant="label">¿Qué quieres publicar?</FieldLegend>
            <div className="grid gap-2 sm:grid-cols-2">
              {KIND_OPTIONS.map(({ value, label, description }) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 has-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                >
                  <input
                    type="radio"
                    value={value}
                    className="mt-1 accent-primary outline-none"
                    {...register("kind")}
                  />
                  <span className="text-sm">
                    <span className="block font-medium">{label}</span>
                    <span className="text-muted-foreground">{description}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldError>{errors.kind?.message}</FieldError>
          </FieldSet>
        )}
        <TextField
          label="Título"
          autoComplete="off"
          error={errors.title?.message}
          {...register("title")}
        />
        <MentionTextareaField
          label="Contenido"
          description="Puedes usar Markdown: **negrita**, `código`, listas y tablas. Menciona a alguien con @."
          className="min-h-48"
          error={errors.body?.message}
          {...register("body")}
        />
        <SelectField
          label="Categoría"
          placeholder="Elige una categoría"
          options={categories.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
          error={errors.categoryId?.message}
          {...register("categoryId")}
        />
        <TextField
          label="Etiquetas (opcional)"
          description="Hasta 5, separadas por comas. Por ejemplo: postman, api, c#"
          autoComplete="off"
          autoCapitalize="none"
          error={errors.tags?.message}
          {...register("tags")}
        />
        <AttachmentsField attachments={attachments} disabled={isBusy} />
        <FieldError>{errors.root?.serverError?.message}</FieldError>
        <Button
          type="submit"
          className="h-10 w-full sm:w-fit sm:px-6"
          disabled={isBusy}
        >
          {post
            ? isBusy
              ? "Guardando…"
              : "Guardar cambios"
            : isBusy
              ? "Publicando…"
              : "Publicar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
