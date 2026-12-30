import { CircleCheckIcon, FileTextIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  attachmentPath,
  formatFileSize,
  isImage,
  type Attachment,
} from "@/features/attachments/files";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import { PostStatus } from "@/features/posts/components/post-meta";
import type { FeedAnswer, FeedPost } from "@/features/posts/feed";
import { answerPath, postPath } from "@/features/posts/paths";
import { formatWhen } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

const AVATAR_CLASS = "size-8 text-xs @lg:size-9 @lg:text-[13px]";

type PostCardProps = {
  post: FeedPost;
  now: Date;
  /** La publicó quien consulta. */
  isOwn: boolean;
};

/**
 * Una publicación y, debajo, la respuesta que mejor la resuelve. Las medidas
 * dependen del ancho de la tarjeta (@container), no del de la pantalla.
 */
export function PostCard({ post, now, isOwn }: PostCardProps) {
  const { answer } = post;
  const isWaiting = post.status === "pending";
  const titleId = `post-title-${post.id}`;

  return (
    <div className="@container relative rounded-[18px] bg-card shadow-[0_1px_2px_oklch(0.2_0.02_255/4%)] ring-1 ring-sidebar-border transition-colors hover:bg-[color-mix(in_oklch,var(--card),var(--foreground)_2%)] dark:shadow-none">
      <div className="flex flex-col gap-6 p-4 @lg:px-6 @lg:pt-6 @lg:pb-5">
        <Turn
          speaker={<MemberAvatar member={post.author} className={AVATAR_CLASS} />}
          line={isWaiting ? "dashed" : answer ? "solid" : undefined}
        >
          <div className="flex min-h-9 items-center gap-2">
            <div className="min-w-0 flex-1 text-[13px]/[18px] text-muted-foreground">
              <p className="truncate text-sm/[18px]">
                <span className="relative z-10">
                  <MemberLink member={post.author} />
                </span>
              </p>
              <p className="truncate">
                <time dateTime={post.createdAt}>
                  {formatWhen(post.createdAt, now)}
                </time>
                <span className={cn(!isWaiting && "hidden @sm:inline")}>
                  {" · "}
                  {post.category.name}
                </span>
              </p>
            </div>
            {!isWaiting && (
              <div className="shrink-0">
                <PostStatus post={post} now={now} />
              </div>
            )}
            <div className="relative z-10 -mr-2">
              <FavoriteButton
                target={{ post_id: post.id }}
                isSaved={post.isSaved}
                titleId={titleId}
              />
            </div>
          </div>
          <h2
            id={titleId}
            className="mt-1 text-[17px]/6 font-semibold tracking-[-0.005em] text-balance wrap-anywhere @lg:text-[19px]/7"
          >
            {/* El enlace ocupa toda la tarjeta. */}
            <Link
              href={postPath(post.id)}
              className="outline-none after:absolute after:inset-0 after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {post.title}
            </Link>
          </h2>
          {post.excerpt.text && (
            <p className="mt-1 line-clamp-2 text-[15px]/6 text-pretty wrap-anywhere text-foreground/80">
              {post.excerpt.text}
            </p>
          )}
          {post.excerpt.code && (
            <pre className="mt-3 overflow-hidden rounded-[10px] bg-background px-4 py-3 font-mono text-[13px]/5 text-ellipsis text-foreground/80 ring-1 ring-sidebar-border ring-inset">
              {post.excerpt.code}
            </pre>
          )}
          {post.file && <FilePreview file={post.file} />}
        </Turn>

        {answer && (
          <Turn
            speaker={<MemberAvatar member={answer.author} className={AVATAR_CLASS} />}
          >
            <Answer answer={answer} now={now} />
            {post.answerCount > 1 && (
              <Link
                href={postPath(post.id)}
                aria-describedby={titleId}
                className="relative z-10 mt-2 inline-block rounded-sm text-[13px]/5 text-link underline-offset-3 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {post.answerCount === 2
                  ? "Ver la otra respuesta"
                  : `Ver las otras ${post.answerCount - 1} respuestas`}
              </Link>
            )}
          </Turn>
        )}
        {isWaiting && (
          <Turn
            speaker={
              <span
                aria-hidden
                className={cn(
                  AVATAR_CLASS,
                  "rounded-full border-2 border-dashed border-muted-foreground/35",
                )}
              />
            }
          >
            <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <PostStatus post={post} now={now} />
              {!isOwn && (
                <Link
                  href={answerPath(post.id)}
                  aria-describedby={titleId}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "relative z-10 px-3.5",
                  )}
                >
                  Responder
                </Link>
              )}
            </div>
          </Turn>
        )}
      </div>
    </div>
  );
}

type TurnProps = {
  /** Fotografía de quien habla. */
  speaker: ReactNode;
  /** Une a quien publica con quien responde; punteada si nadie lo ha hecho. */
  line?: "solid" | "dashed";
  children: ReactNode;
};

/** Lo que dice una persona, con su fotografía a la izquierda. */
function Turn({ speaker, line, children }: TurnProps) {
  return (
    <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 @lg:grid-cols-[2.25rem_minmax(0,1fr)] @lg:gap-x-4">
      <div className="flex flex-col items-center gap-2">
        {speaker}
        {line && (
          <span
            aria-hidden
            className={cn(
              "-mb-5 w-0.5 flex-1 rounded-full",
              line === "solid"
                ? "bg-border"
                : "bg-[repeating-linear-gradient(var(--border)_0_4px,transparent_4px_10px)]",
            )}
          />
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Answer({ answer, now }: { answer: FeedAnswer; now: Date }) {
  return (
    <>
      <p className="flex min-h-9 flex-wrap items-center gap-x-2 text-[13px]/5 text-muted-foreground">
        <span className="relative z-10 text-sm">
          <MemberLink member={answer.author} />
        </span>
        {answer.isSolution ? (
          <span className="inline-flex items-center gap-1.5 text-status-solved">
            <CircleCheckIcon aria-hidden className="size-4 stroke-[1.75]" />
            Solución
          </span>
        ) : (
          <time dateTime={answer.createdAt}>
            {formatWhen(answer.createdAt, now)}
          </time>
        )}
      </p>
      <p className="line-clamp-3 text-[15px]/6 text-pretty wrap-anywhere">
        {answer.text}
      </p>
    </>
  );
}

function FilePreview({ file }: { file: Attachment }) {
  if (isImage(file)) {
    return (
      // next/image la pediría sin la sesión, y no podría verla. El alto es
      // fijo para que la lista no salte mientras carga.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={attachmentPath(file.id)}
        alt={`Imagen adjunta: ${file.name}`}
        loading="lazy"
        className="mt-3 aspect-2/1 w-full rounded-xl bg-muted object-contain ring-1 ring-sidebar-border dark:brightness-90"
      />
    );
  }
  return (
    <p className="mt-3 flex w-fit max-w-full items-center gap-3 rounded-xl bg-background py-2 pr-4 pl-2 text-[13px]/[18px] text-muted-foreground">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-card">
        <FileTextIcon aria-hidden className="size-[18px] stroke-[1.75]" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm/[18px] font-medium text-foreground">
          {file.name}
        </span>
        {formatFileSize(file.size)}
      </span>
    </p>
  );
}
