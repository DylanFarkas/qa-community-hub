import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { requireActiveUser } from "@/features/auth/session";
import { AvatarForm } from "@/features/members/components/avatar-form";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { ProfileForm } from "@/features/members/components/profile-form";
import { memberPath } from "@/features/members/paths";
import { getMember } from "@/features/members/queries";
import { ModerateAvatarButton } from "@/features/moderation/components/moderate-avatar-button";
import { PostFeed } from "@/features/posts/components/post-feed";
import { parseCursor } from "@/features/posts/cursor";
import { listPosts } from "@/features/posts/queries";
import { formatDate } from "@/lib/format-date";

type Props = PageProps<"/members/[username]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const member = await getMember((await params).username);
  return { title: member ? member.fullName : "Perfil no encontrado" };
}

export default function MemberPage(props: Props) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <MemberProfile {...props} />
    </Suspense>
  );
}

async function MemberProfile({ params, searchParams }: Props) {
  const user = await requireActiveUser();
  const member = await getMember((await params).username);
  if (!member) notFound();

  const cursor = parseCursor((await searchParams).cursor);
  const isOwn = member.id === user.id;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start gap-4">
        <MemberAvatar member={member} className="size-20 text-2xl" />
        <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {member.fullName}
          </h1>
          {member.role === "admin" && (
            <Badge variant="secondary">Administrador</Badge>
          )}
          {!member.isActive && <Badge variant="outline">Cuenta inactiva</Badge>}
        </div>
        {member.jobTitle && <p>{member.jobTitle}</p>}
        <p className="text-sm text-muted-foreground">
          @{member.username} · En la comunidad desde el{" "}
          <time dateTime={member.joinedAt}>{formatDate(member.joinedAt)}</time>
        </p>
        </div>
      </header>

      {isOwn && (
        <>
          <AvatarForm hasAvatar={member.avatarPath !== null} />
          <ProfileForm jobTitle={member.jobTitle} />
        </>
      )}
      {!isOwn && user.role === "admin" && (
        <div>
          <ModerateAvatarButton
            accountId={member.id}
            hasAvatar={member.avatarPath !== null}
          />
        </div>
      )}

      <section aria-labelledby="member-posts" className="flex flex-col gap-4">
        <h2 id="member-posts" className="text-lg font-semibold">
          {isOwn ? "Tus publicaciones" : "Sus publicaciones"}
        </h2>
        <PostFeed
          page={await listPosts({ cursor, authorId: member.id })}
          userId={user.id}
          isFirstPage={!cursor}
          pathFor={(next) => memberPath(member.username, next)}
          empty={
            <EmptyState
              title={
                isOwn
                  ? "Todavía no has publicado nada"
                  : "Todavía no ha publicado nada"
              }
            />
          }
        />
      </section>
    </div>
  );
}
