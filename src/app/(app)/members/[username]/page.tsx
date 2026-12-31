import { CircleCheckIcon, MessageSquareReplyIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Pager } from "@/components/pager";
import { buttonVariants } from "@/components/ui/button";
import { requireActiveUser } from "@/features/auth/session";
import { WritingList } from "@/features/members/components/writing-list";
import { memberPath, type MemberTab } from "@/features/members/paths";
import { getMember, getParticipation } from "@/features/members/queries";
import { PostStatus } from "@/features/posts/components/post-meta";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import { parseCursor, type PostCursor } from "@/features/posts/cursor";
import { NEW_POST_PATH, postPath } from "@/features/posts/paths";
import { listPosts } from "@/features/posts/queries";
import { listRepliesBy } from "@/features/replies/queries";
import { formatWhen } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

type Props = PageProps<"/members/[username]">;

const TABS: { tab: MemberTab; label: string }[] = [
  { tab: "posts", label: "Publicaciones" },
  { tab: "replies", label: "Respuestas" },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const member = await getMember((await params).username);
  return { title: member ? member.fullName : "Perfil no encontrado" };
}

export default function MemberPage(props: Props) {
  return (
    <Suspense
      fallback={
        <>
          <p className="sr-only">Cargando…</p>
          <div aria-hidden className="flex flex-col gap-4 pt-14">
            <div className="h-5 w-3/5 rounded-full bg-muted" />
            <div className="h-3 w-full rounded-full bg-muted" />
            <div className="h-3 w-2/3 rounded-full bg-muted" />
          </div>
        </>
      }
    >
      <MemberWriting {...props} />
    </Suspense>
  );
}

/** Lo que escribió: sus publicaciones o sus respuestas. */
async function MemberWriting({ params, searchParams }: Props) {
  const user = await requireActiveUser();
  const member = await getMember((await params).username);
  if (!member) notFound();

  const query = await searchParams;
  const tab: MemberTab = query.tab === "replies" ? "replies" : "posts";
  const cursor = parseCursor(query.cursor);
  const isOwn = member.id === user.id;
  const [participation, { list, nextCursor }] = await Promise.all([
    getParticipation(member.id),
    tab === "posts"
      ? readPosts(member.id, cursor)
      : readReplies(member.id, cursor),
  ]);

  if (participation.posts + participation.replies === 0) {
    return isOwn ? (
      <EmptyState
        title="Todavía no has publicado nada"
        description="Tus preguntas, aportes y respuestas aparecerán aquí"
        action={
          <Link
            href={NEW_POST_PATH}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "px-3.5",
            )}
          >
            Crear una publicación
          </Link>
        }
      />
    ) : (
      <EmptyState title="Todavía no ha publicado nada" />
    );
  }

  const verb = isOwn ? "has" : "ha";
  const emptyTitle = cursor
    ? "No hay nada más"
    : `Todavía no ${verb} ${tab === "posts" ? "publicado nada" : "respondido"}`;
  return (
    <>
      <nav aria-label="Mostrar" className="flex flex-wrap gap-0.5">
        {TABS.map(({ tab: option, label }) => (
          <Link
            key={option}
            href={memberPath(member.username, { tab: option })}
            scroll={false}
            aria-current={option === tab ? "true" : undefined}
            className={TAB_CLASS}
          >
            {label}
            <span className="font-normal tabular-nums">
              {participation[option]}
            </span>
          </Link>
        ))}
      </nav>
      {list ?? <EmptyState title={emptyTitle} />}
      <div className="mt-4">
        <Pager
          first={
            cursor && {
              href: memberPath(member.username, { tab }),
              label: "Volver a las más recientes",
            }
          }
          next={
            nextCursor
              ? {
                  href: memberPath(member.username, {
                    tab,
                    cursor: nextCursor,
                  }),
                  label: "Ver más antiguas",
                }
              : null
          }
        />
      </div>
    </>
  );
}

async function readPosts(authorId: string, cursor: PostCursor | null) {
  const { posts, nextCursor } = await listPosts({ authorId, cursor });
  const now = new Date();
  const list = posts.length > 0 && (
    <WritingList
      label="Publicaciones"
      items={posts.map((post) => ({
        id: post.id,
        href: postPath(post.id),
        title: post.title,
        text: post.excerpt.text,
        meta: (
          <>
            <PostStatus post={post} now={now} />
            <span>{post.category.name}</span>
            {/* Si nadie ha respondido, el estado ya dice hace cuánto. */}
            {post.status !== "pending" && (
              <time dateTime={post.createdAt}>
                {formatWhen(post.createdAt, now)}
              </time>
            )}
          </>
        ),
      }))}
    />
  );
  return { list: list || null, nextCursor };
}

async function readReplies(authorId: string, cursor: PostCursor | null) {
  const { replies, nextCursor } = await listRepliesBy(authorId, cursor);
  const now = new Date();
  const list = replies.length > 0 && (
    <WritingList
      label="Respuestas"
      items={replies.map((reply) => ({
        id: reply.id,
        href: reply.path,
        title: reply.postTitle,
        text: reply.text,
        meta: (
          <>
            {reply.isSolution ? (
              <span className="inline-flex items-center gap-1.5 text-status-solved">
                <CircleCheckIcon aria-hidden className="size-4 stroke-[1.75]" />
                Solución
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareReplyIcon
                  aria-hidden
                  className="size-4 stroke-[1.75]"
                />
                Respuesta
              </span>
            )}
            <span>{reply.category}</span>
            <time dateTime={reply.createdAt}>
              {formatWhen(reply.createdAt, now)}
            </time>
          </>
        ),
      }))}
    />
  );
  return { list: list || null, nextCursor };
}
