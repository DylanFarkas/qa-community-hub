import type { ReactNode } from "react";
import { Detail, DetailsPanel } from "@/components/details-panel";
import {
  DetailsSkeleton,
  Loading,
  Skeleton,
  TabsSkeleton,
  WritingSkeleton,
} from "@/components/skeleton";
import { Badge } from "@/components/ui/badge";
import { ReplacePassword } from "@/features/auth/components/replace-password";
import { AvatarForm } from "@/features/members/components/avatar-form";
import { JobTitle } from "@/features/members/components/job-title";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import type { Member } from "@/features/members/queries";
import { ModerateAvatarButton } from "@/features/moderation/components/moderate-avatar-button";
import { PAPER_CLASS, PostSheet } from "@/features/posts/components/post-sheet";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

type MemberSheetProps = {
  member: Member;
  /** Cuántas de sus respuestas se aceptaron como solución. */
  solutions: number;
  /** Correo de la cuenta, si es la propia; en la de otra persona, null. */
  ownEmail: string | null;
  /** Quien la está viendo puede retirar la fotografía. */
  canModerate: boolean;
  /** Lo que escribió. */
  children: ReactNode;
};

const AVATAR_CLASS = "size-18 text-2xl @2xl:size-20 @2xl:text-[1.625rem]";

/** El perfil de una persona; en el propio, también lo de su cuenta. */
export function MemberSheet({
  member,
  solutions,
  ownEmail,
  canModerate,
  children,
}: MemberSheetProps) {
  const isOwn = ownEmail !== null;

  return (
    <PostSheet as="section">
      <header
        className={cn(
          PAPER_CLASS,
          "grid grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-4 pt-6 pb-6 @2xl:gap-x-5 @4xl:pt-10",
        )}
      >
        {isOwn ? (
          <AvatarForm member={member} className={AVATAR_CLASS} />
        ) : (
          <MemberAvatar member={member} className={AVATAR_CLASS} />
        )}
        <div>
          <h1 className="text-[1.375rem]/7 font-semibold tracking-tight wrap-anywhere @2xl:text-[2rem]/10 @2xl:tracking-[-0.015em]">
            {member.fullName}
          </h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground empty:hidden @2xl:text-base">
            {member.jobTitle}
            {member.role === "admin" && (
              <Badge variant="secondary">Administrador</Badge>
            )}
            {!member.isActive && (
              <Badge variant="secondary">Cuenta inactiva</Badge>
            )}
          </p>
        </div>
      </header>

      <DetailsPanel
        label="Datos de la persona"
        summary={
          <span className="py-1 text-sm font-medium">
            {isOwn ? "Tus datos y tu cuenta" : "Datos"}
          </span>
        }
      >
        <dl className="grid gap-3">
          {isOwn ? (
            <JobTitle jobTitle={member.jobTitle} />
          ) : (
            member.jobTitle && <Detail label="Cargo">{member.jobTitle}</Detail>
          )}
          <Detail label="Usuario">@{member.username}</Detail>
          <Detail label="Se unió">
            <time dateTime={member.joinedAt}>{formatDate(member.joinedAt)}</time>
          </Detail>
          {solutions > 0 && <Detail label="Soluciones">{solutions}</Detail>}
        </dl>

        {isOwn && (
          <section
            aria-labelledby="account"
            className="mt-6 grid gap-4 border-t pt-6"
          >
            <h2 id="account" className="text-sm/5 font-medium">
              Cuenta
            </h2>
            <dl className="text-sm/5">
              <dt className="text-[0.8125rem]/5 text-muted-foreground">Correo</dt>
              <dd className="wrap-anywhere">{ownEmail}</dd>
            </dl>
            <ReplacePassword />
            <p className="text-[0.8125rem]/[1.125rem] text-muted-foreground">
              Tu nombre lo cambia un administrador
            </p>
          </section>
        )}
        {canModerate && (
          <ModerateAvatarButton
            accountId={member.id}
            hasAvatar={member.avatarPath !== null}
          />
        )}
      </DetailsPanel>

      <div className={cn(PAPER_CLASS, "pt-5 pb-28 md:pb-16 @4xl:col-start-1 @4xl:pt-2")}>
        {children}
      </div>
    </PostSheet>
  );
}

/** Reserva el lugar del perfil mientras llega. */
export function MemberSheetSkeleton() {
  return (
    <PostSheet as="section">
      <div className={PAPER_CLASS}>
        <Loading className="flex items-center gap-4 pt-6 pb-6 @2xl:gap-5 @4xl:pt-10">
          <Skeleton className={cn("shrink-0 rounded-full", AVATAR_CLASS)} />
          <div className="flex flex-1 flex-col gap-3">
            <Skeleton className="h-6 w-3/5 @2xl:h-8" />
            <Skeleton className="h-4 w-2/5" />
          </div>
        </Loading>
        <TabsSkeleton widths={["w-32", "w-28"]} className="pt-5 @4xl:pt-2" />
        <Loading className="divide-y divide-sidebar-border">
          <WritingSkeleton />
          <WritingSkeleton />
        </Loading>
      </div>
      <DetailsSkeleton />
    </PostSheet>
  );
}
