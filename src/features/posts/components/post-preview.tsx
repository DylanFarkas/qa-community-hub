"use client";

import { memo, useDeferredValue, useMemo, type MouseEvent } from "react";
import { useWatch, type Control } from "react-hook-form";
import { Markdown } from "@/components/markdown";
import { FileChip } from "@/features/attachments/components/file-chip";
import { SelectedImage } from "@/features/attachments/components/selected-image";
import type { SelectedFile } from "@/features/attachments/components/use-attachments";
import { isImageName } from "@/features/attachments/files";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { memberPath } from "@/features/members/paths";
import type { Member } from "@/features/members/queries";
import { POST_KIND_ICONS } from "@/features/posts/components/post-kind-icons";
import { POST_KIND_LABELS } from "@/features/posts/labels";
import type { Category } from "@/features/posts/queries";
import type { CreatePostValues } from "@/features/posts/schemas";
import { parseTags } from "@/features/posts/tags";
import { cn } from "@/lib/utils";

const Body = memo(Markdown);

export type PostPreviewProps = {
  control: Control<CreatePostValues>;
  files: SelectedFile[];
  categories: Category[];
  author: Pick<Member, "fullName" | "jobTitle" | "avatarPath">;
  /** Para enlazar solo las menciones de quien existe. */
  usernames: string[];
  isNew: boolean;
};

/** Cómo se verá la publicación con lo que hay escrito en el formulario. */
export function PostPreview({
  control,
  files,
  categories,
  author,
  usernames,
  isNew,
}: PostPreviewProps) {
  const values = useWatch({ control });
  // Interpretar un texto largo no debe demorar lo que se escribe.
  const body = useDeferredValue(values.body ?? "");
  const mentionPath = useMemo(() => {
    const known = new Set(usernames);
    return (username: string) =>
      known.has(username) ? memberPath(username) : null;
  }, [usernames]);

  const kind = values.kind ?? "question";
  const KindIcon = POST_KIND_ICONS[kind];
  const title = values.title?.trim();
  const tags = parseTags(values.tags ?? "");
  const category = categories.find(({ id }) => String(id) === values.categoryId);

  return (
    <div onClickCapture={openInNewTab}>
      <p className="flex items-center gap-1.5 text-[0.8125rem]/5 text-muted-foreground">
        <KindIcon aria-hidden className="size-4 stroke-[1.75]" />
        {POST_KIND_LABELS[kind]}
      </p>
      <h3
        className={cn(
          "mt-3 mb-4 text-[1.375rem]/[1.8125rem] font-semibold tracking-[-0.01em] text-balance wrap-anywhere @4xl:text-[1.625rem]/[2.125rem]",
          !title && "text-muted-foreground",
        )}
      >
        {title || "Sin título"}
      </h3>
      <div className="mb-5 flex items-center gap-3">
        <MemberAvatar member={author} className="size-9 text-[0.8125rem]" />
        <p className="min-w-0 text-[0.8125rem]/[1.125rem] text-muted-foreground">
          <span className="block">
            <span className="text-sm/[18px] font-medium text-foreground">
              {author.fullName}
            </span>
            {author.jobTitle && ` · ${author.jobTitle}`}
          </span>
          {isNew && "Ahora · "}
          {category?.name ?? "Sin categoría"}
        </p>
      </div>
      {body.trim() ? (
        <Body text={body} idPrefix="preview" mentionPath={mentionPath} />
      ) : (
        <p className="text-muted-foreground">Sin contenido todavía</p>
      )}
      {files.length > 0 && (
        <ul className="mt-4 flex flex-col items-start gap-3">
          {files.map((selected) => (
            <li key={selected.key} className="max-w-full">
              {isImageName(selected.name) ? (
                <SelectedImage
                  selected={selected}
                  alt={`Imagen adjunta: ${selected.name}`}
                  className="max-h-120 min-h-16 max-w-full rounded-xl bg-muted object-contain ring-1 ring-sidebar-border dark:brightness-90"
                />
              ) : (
                <FileChip file={selected} />
              )}
            </li>
          ))}
        </ul>
      )}
      {tags.length > 0 && (
        <p className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem]/5 text-muted-foreground">
          {tags.map((tag) => (
            <span key={tag} className="wrap-anywhere">
              #{tag}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/** Un enlace que reemplace esta página haría perder lo escrito. */
function openInNewTab(event: MouseEvent) {
  const link = (event.target as Element).closest("a");
  // Los que empiezan por "#" llevan a las notas del mismo texto.
  if (!link || link.getAttribute("href")?.startsWith("#")) return;
  event.preventDefault();
  window.open(link.href, "_blank", "noopener,noreferrer");
}
