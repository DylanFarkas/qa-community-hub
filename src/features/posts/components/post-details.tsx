import { CircleCheckIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import { ModeratePostButton } from "@/features/moderation/components/moderate-post-button";
import { DeletePostButton } from "@/features/posts/components/delete-post-button";
import { DetailsPanel } from "@/features/posts/components/details-panel";
import { DuplicateButton } from "@/features/posts/components/duplicate-button";
import { PostStatus } from "@/features/posts/components/post-meta";
import { RelatedPosts } from "@/features/posts/components/related-posts";
import { editPostPath } from "@/features/posts/paths";
import type { Post } from "@/features/posts/queries";
import { messageElementId } from "@/features/replies/message-id";
import { formatDateTime } from "@/lib/format-date";
import { formatWhen } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

export type PostDetailsProps = {
  post: Post;
  /** Quien publicó y quienes han escrito en el hilo. */
  participants: { id: string; fullName: string; avatarPath: string | null }[];
  isAuthor: boolean;
  /** Quien la está viendo es administrador. */
  isAdmin: boolean;
  /** Con respuestas, su autor ya no puede eliminarla. */
  hasReplies: boolean;
  isSaved: boolean;
  now: Date;
};

const MAX_AVATARS = 10;
const ACTION_CLASS = buttonVariants({ variant: "ghost", size: "row" });

/** Datos y acciones de una publicación, a un lado o bajo el título. */
export function PostDetails({
  post,
  participants,
  isAuthor,
  isAdmin,
  hasReplies,
  isSaved,
  now,
}: PostDetailsProps) {
  const isQuestion = post.kind === "question";

  return (
    <aside
      aria-label="Detalles de la publicación"
      className="mx-auto w-full max-w-190 px-5 @2xl:px-10 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1 @4xl:border-l @4xl:px-0"
    >
      <DetailsPanel
        summary={
          <>
            <MemberAvatar member={post.author} className="size-9 text-[13px]" />
            <span className="min-w-0 text-[13px]/5 text-muted-foreground">
              <span className="block truncate">
                <span className="text-sm font-medium text-foreground">
                  {post.author.fullName}
                </span>
                {" · "}
                {formatWhen(post.createdAt, now)}
              </span>
              <PostStatus post={post} now={now} />
            </span>
          </>
        }
      >
        <dl className="grid gap-3">
          <Detail
            label={isQuestion ? "Estado" : "Tipo"}
            className="hidden @4xl:grid"
          >
            <PostStatus post={post} now={now} />
          </Detail>
          <Detail label="Categoría">{post.category.name}</Detail>
          <Detail label={isQuestion ? "Pregunta de" : "Aporte de"}>
            <span className="flex gap-2">
              <MemberAvatar
                member={post.author}
                className="-my-0.5 size-6 text-[10px]"
              />
              <span className="min-w-0">
                <MemberLink member={post.author} />
                {post.author.jobTitle && (
                  <span className="block text-[13px]/[18px] text-muted-foreground">
                    {post.author.jobTitle}
                  </span>
                )}
              </span>
            </span>
          </Detail>
          <Detail label="Publicada">
            <Moment date={post.createdAt} now={now} />
          </Detail>
          {post.editedAt && (
            <Detail label="Editada">
              <Moment date={post.editedAt} now={now} />
            </Detail>
          )}
          {participants.length > 1 && (
            <Detail label="Participan">
              <span
                role="img"
                aria-label={participants
                  .map(({ fullName }) => fullName)
                  .join(", ")}
                className="-my-0.5 flex flex-wrap items-center gap-0.5"
              >
                {participants.slice(0, MAX_AVATARS).map((member) => (
                  <MemberAvatar
                    key={member.id}
                    member={member}
                    className="size-6 text-[10px]"
                  />
                ))}
                {participants.length > MAX_AVATARS && (
                  <span className="ml-1 text-[13px] text-muted-foreground">
                    +{participants.length - MAX_AVATARS}
                  </span>
                )}
              </span>
            </Detail>
          )}
          {post.tags.length > 0 && (
            <Detail label="Etiquetas">
              <ul
                aria-label="Etiquetas"
                className="flex flex-wrap gap-x-3 gap-y-1"
              >
                {post.tags.map((tag) => (
                  <li key={tag} className="wrap-anywhere">
                    #{tag}
                  </li>
                ))}
              </ul>
            </Detail>
          )}
        </dl>

        <hr className="mt-6 mb-4 hidden @4xl:block" />
        <div className="-mx-2.5 mt-4 flex flex-col gap-0.5">
          {post.solutionId && (
            <a
              href={`#${messageElementId(post.solutionId)}`}
              className={ACTION_CLASS}
            >
              <CircleCheckIcon aria-hidden className="text-muted-foreground" />
              Ver la solución
            </a>
          )}
          <div className="hidden @4xl:block">
            <FavoriteButton
              target={{ post_id: post.id }}
              isSaved={isSaved}
              size="row"
            />
          </div>
          {isAuthor && (
            <Link href={editPostPath(post.id)} className={ACTION_CLASS}>
              <PencilIcon aria-hidden className="text-muted-foreground" />
              Editar
            </Link>
          )}
          {isAdmin && isQuestion && (
            <DuplicateButton
              postId={post.id}
              isDuplicate={post.original !== null}
            />
          )}
          {isAuthor && !hasReplies && <DeletePostButton postId={post.id} />}
          {isAuthor && hasReplies && (
            <p className="px-2.5 py-1 text-[13px]/[18px] text-muted-foreground">
              No puedes eliminarla porque ya tiene respuestas
            </p>
          )}
          {isAdmin && !isAuthor && (
            <ModeratePostButton postId={post.id} hasReplies={hasReplies} />
          )}
        </div>
        <Suspense>
          <RelatedPosts
            postId={post.id}
            now={now}
            className="mt-4 hidden border-t pt-5 @4xl:block"
          />
        </Suspense>
      </DetailsPanel>
    </aside>
  );
}

function Detail({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 text-sm/5",
        className,
      )}
    >
      <dt className="text-[13px]/5 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-anywhere">{children}</dd>
    </div>
  );
}

function Moment({ date, now }: { date: string; now: Date }) {
  return (
    <time dateTime={date} title={formatDateTime(date)}>
      {formatWhen(date, now)}
    </time>
  );
}
