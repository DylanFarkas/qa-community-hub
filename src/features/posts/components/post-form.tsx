"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldAlertIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type UseFormRegister,
} from "react-hook-form";
import { MarkdownToolbar } from "@/components/markdown-toolbar";
import { SelectField } from "@/components/select-field";
import { Pane, PANES_PAGE_CLASS } from "@/components/pane";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { AttachmentsButton } from "@/features/attachments/components/attachments-button";
import { ChosenFiles } from "@/features/attachments/components/chosen-files";
import { useAttachments } from "@/features/attachments/components/use-attachments";
import { MentionTextarea } from "@/features/members/components/mention-textarea";
import { createPost, updatePost } from "@/features/posts/actions";
import {
  COMPOSER_HEADER_CLASS,
  COMPOSER_PANES_CLASS,
} from "@/features/posts/components/composer-layout";
import { POST_KIND_ICONS } from "@/features/posts/components/post-kind-icons";
import type { PostPreviewProps } from "@/features/posts/components/post-preview";
import { TagsField } from "@/features/posts/components/tags-field";
import { POST_KIND_LABELS } from "@/features/posts/labels";
import { postPath } from "@/features/posts/paths";
import type { Post } from "@/features/posts/queries";
import {
  createPostSchema,
  POST_KINDS,
  type CreatePostValues,
  type PostKind,
} from "@/features/posts/schemas";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";
import { useIsReady } from "@/lib/use-is-ready";
import { cn } from "@/lib/utils";

// Aparte, para que el formulario responda sin esperar al que interpreta Markdown.
const PostPreview = dynamic(() =>
  import("@/features/posts/components/post-preview").then(
    (module) => module.PostPreview,
  ),
);

const PLACEHOLDERS: Record<PostKind, { title: string; body: string }> = {
  question: {
    title: "¿Qué quieres preguntar?",
    body: "Cuenta qué necesitas, qué ya intentaste y qué esperabas que pasara",
  },
  contribution: {
    title: "¿Qué quieres compartir?",
    body: "Cuenta qué hiciste, cómo funciona y cuándo sirve",
  },
};

const FIELDS = ["kind", "title", "body", "categoryId", "tags"] as const;

type PostFormProps = Pick<
  PostPreviewProps,
  "categories" | "author" | "usernames"
> & { post?: Post };

export function CreatePostForm(props: Omit<PostFormProps, "post">) {
  return <PostForm {...props} />;
}

/** Al entrar de nuevo a editar, parte de lo guardado y no de un intento viejo. */
export function EditPostForm(props: Required<PostFormProps>) {
  const { bfcacheId } = useRouter();
  return <PostForm key={bfcacheId} {...props} />;
}

function PostForm({ categories, author, usernames, post }: PostFormProps) {
  const id = useId();
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  /** Solo cuando no caben el formulario y la vista previa. */
  const [isPreviewing, setIsPreviewing] = useState(false);
  // Los campos también los reciben como defaultValue: así llegan llenos desde el
  // servidor y la página no salta al llenarse.
  const initialValues: CreatePostValues = {
    kind: post?.kind ?? "question",
    title: post?.title ?? "",
    body: post?.body ?? "",
    categoryId: post ? String(post.category.id) : "",
    tags: post?.tags.join(", ") ?? "",
  };
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    reset,
    formState,
  } = useForm<CreatePostValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: initialValues,
  });
  const placeholders = PLACEHOLDERS[useWatch({ control, name: "kind" })];
  const { errors, isSubmitting } = formState;
  const attachments = useAttachments(post?.attachments);
  const isBusy = isSubmitting || isNavigating;
  // Al arrancar, React devuelve a su valor inicial los campos que llegan con
  // texto: lo que se escribiera antes se perdería.
  const isReadOnly = !useIsReady() && Boolean(post);
  const heading = post ? "Editar publicación" : "Nueva publicación";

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
    const savedId = post?.id ?? result.data?.id;
    startNavigation(() => {
      // Next.js conserva esta página: sin esto, la próxima publicación
      // empezaría con el texto de la anterior.
      if (!post) {
        reset();
        attachments.reset();
      }
      if (savedId) router.replace(postPath(savedId));
    });
  });

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      onPaste={attachments.onPaste}
      noValidate
      className={cn(PANES_PAGE_CLASS, "max-md:bg-card")}
    >
      {/* El que se ve está en la hoja del formulario, que puede ocultarse. */}
      <h1 className="sr-only">{heading}</h1>
      <PreviewSwitch isPreviewing={isPreviewing} onChange={setIsPreviewing} />

      <div className={COMPOSER_PANES_CLASS}>
        <Pane
          aria-label="Formulario"
          className={cn("bg-card", isPreviewing && "hidden @4xl:flex")}
        >
          <div className={COMPOSER_HEADER_CLASS}>
            <span aria-hidden className="text-[0.9375rem]/6 font-semibold">
              {heading}
            </span>
            {!post && <KindSwitch initialKind={initialValues.kind} register={register} />}
          </div>

          <div className="relative flex flex-1 flex-col gap-5 px-4 py-5 max-md:[&_:is(input,select,textarea)]:scroll-mb-16 md:min-h-0 md:overflow-y-auto md:px-5 md:py-6">
            <FieldError>{errors.kind?.message}</FieldError>
            <div className="flex flex-col gap-2">
              <Textarea
                rows={1}
                aria-label="Título"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title && `${id}-title-error`}
                placeholder={placeholders.title}
                autoComplete="off"
                enterKeyHint="next"
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) {
                    return;
                  }
                  // El título es una sola frase, aunque ocupe varias líneas.
                  event.preventDefault();
                  setFocus("body");
                }}
                className="min-h-7 resize-none rounded-none border-0 bg-transparent p-0 text-[1.375rem]/7 font-semibold wrap-anywhere focus-visible:ring-0 aria-invalid:ring-0 md:text-[1.375rem]/7 dark:bg-transparent"
                readOnly={isReadOnly}
                defaultValue={initialValues.title}
                {...register("title")}
              />
              <FieldError id={`${id}-title-error`}>
                {errors.title?.message}
              </FieldError>
            </div>

            <div className="flex flex-col gap-2">
              <div className="@container rounded-xl ring-1 ring-input transition-shadow has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-ring has-[textarea[aria-invalid=true]]:ring-destructive">
                <div className="flex flex-wrap items-center border-b border-sidebar-border px-1.5 py-1">
                  <MarkdownToolbar
                    textareaId={`${id}-body`}
                    disabled={isBusy}
                  />
                  <AttachmentsButton
                    attachments={attachments}
                    disabled={isBusy}
                  />
                </div>
                <MentionTextarea
                  id={`${id}-body`}
                  aria-label="Contenido"
                  aria-invalid={Boolean(errors.body)}
                  aria-describedby={`${id}-warning ${id}-body-error`}
                  placeholder={placeholders.body}
                  className="min-h-50 resize-none rounded-none border-0 bg-transparent px-4 py-3 text-base/6 focus-visible:ring-0 aria-invalid:ring-0 md:text-[0.9375rem]/6 dark:bg-transparent"
                  readOnly={isReadOnly}
                  defaultValue={initialValues.body}
                  {...register("body")}
                />
                <div className="px-3 pb-3 empty:hidden">
                  <ChosenFiles attachments={attachments} disabled={isBusy} />
                </div>
              </div>
              <FieldError id={`${id}-body-error`}>
                {errors.body?.message}
              </FieldError>
              <FieldError>{attachments.error}</FieldError>
            </div>

            <div className="grid items-start gap-5 @lg:grid-cols-2 @lg:gap-4">
              <SelectField
                label="Categoría"
                placeholder="Elige una categoría"
                options={categories.map(({ id, name }) => ({
                  value: id,
                  label: name,
                }))}
                error={errors.categoryId?.message}
                defaultValue={initialValues.categoryId}
                {...register("categoryId")}
              />
              <Controller
                control={control}
                name="tags"
                render={({ field: { ref, value } }) => (
                  <TagsField
                    ref={ref}
                    value={value}
                    onChange={(tags) =>
                      setValue("tags", tags, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    error={errors.tags?.message}
                    disabled={isBusy}
                  />
                )}
              />
            </div>
          </div>

          {/* En el móvil deja lugar para la barra de navegación. Con el celular
              acostado no se queda fija: no dejaría espacio para escribir. */}
          <div className="sticky bottom-0 [@media(max-height:30rem)]:static z-20 flex shrink-0 flex-col gap-2 border-t border-sidebar-border bg-card px-4 pt-2.5 pb-22 md:static md:rounded-b-[18px] md:px-5 md:py-3">
            <FieldError>{errors.root?.serverError?.message}</FieldError>
            <div className="flex items-center justify-between gap-4">
              <p
                id={`${id}-warning`}
                className="flex gap-2 text-xs/4 text-muted-foreground md:text-[0.8125rem]/[1.125rem]"
              >
                <ShieldAlertIcon
                  aria-hidden
                  className="mt-px hidden size-4 shrink-0 stroke-[1.75] md:block"
                />
                Sin datos de clientes, credenciales ni información interna del
                banco
              </p>
              <Button
                type="submit"
                size="lg"
                className="px-3.5"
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
            </div>
          </div>
        </Pane>

        <Pane
          aria-label="Vista previa"
          className={cn(
            // La hoja es del color del fondo: el código necesita el otro.
            "[--background:var(--card)] max-md:pb-28 md:ring-input",
            !isPreviewing && "hidden @4xl:flex",
          )}
        >
          <div className={cn(COMPOSER_HEADER_CLASS, "@max-4xl:sr-only")}>
            <h2 className="text-[0.9375rem]/6 font-semibold">Vista previa</h2>
          </div>
          <div
            tabIndex={0}
            className="relative flex-1 px-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:min-h-0 md:overflow-y-auto md:rounded-b-[18px] md:px-8 md:py-7"
          >
            <PostPreview
              control={control}
              files={attachments.files}
              categories={categories}
              author={author}
              usernames={usernames}
              isNew={!post}
            />
          </div>
        </Pane>
      </div>
    </form>
  );
}

function PreviewSwitch({
  isPreviewing,
  onChange,
}: {
  isPreviewing: boolean;
  onChange: (isPreviewing: boolean) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Modo"
      className="mx-3 mt-3 mb-1 flex gap-0.5 rounded-[10px] bg-muted p-0.5 md:mx-0 md:mt-0 md:mb-3 @4xl:hidden"
    >
      {[
        { label: "Escribir", value: false },
        { label: "Vista previa", value: true },
      ].map(({ label, value }) => (
        <button
          key={label}
          type="button"
          aria-pressed={isPreviewing === value}
          onClick={() => onChange(value)}
          className={cn(
            SEGMENT_CLASS,
            "flex-1 aria-pressed:bg-segment aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-xs",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function KindSwitch({
  initialKind,
  register,
}: {
  initialKind: PostKind;
  register: UseFormRegister<CreatePostValues>;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Qué quieres publicar</legend>
      <div className="flex gap-0.5 rounded-[10px] bg-muted p-0.5">
        {POST_KINDS.map((kind) => {
          const Icon = POST_KIND_ICONS[kind];
          return (
            <label
              key={kind}
              className={cn(
                SEGMENT_CLASS,
                "relative cursor-pointer has-checked:bg-segment has-checked:font-medium has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-2 has-focus-visible:ring-ring",
              )}
            >
              <input
                type="radio"
                value={kind}
                defaultChecked={kind === initialKind}
                className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
                {...register("kind")}
              />
              <Icon
                aria-hidden
                className="hidden size-4 stroke-[1.75] peer-checked:text-link @md:block"
              />
              {POST_KIND_LABELS[kind]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const SEGMENT_CLASS =
  "flex h-8 items-center justify-center gap-2 rounded-lg px-3 text-sm text-foreground/80 transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";
