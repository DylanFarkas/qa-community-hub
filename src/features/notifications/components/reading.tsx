import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Markdown } from "@/components/markdown";
import { buttonVariants } from "@/components/ui/button";
import { AttachmentList } from "@/features/attachments/components/attachment-list";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import { EventAvatar } from "@/features/notifications/components/inbox-list";
import {
  describeEvent,
  notificationTitle,
  sourcePath,
} from "@/features/notifications/describe";
import { READING_TITLE_ID } from "@/features/notifications/paths";
import type {
  NotificationMessage,
  OpenNotification,
} from "@/features/notifications/queries";
import { formatDateTime } from "@/lib/format-date";
import { formatWhen } from "@/lib/format-elapsed";
import type { MentionPath } from "@/lib/markdown-mentions";
import { cn } from "@/lib/utils";

type ReadingProps = {
  notification: OpenNotification;
  /** La bandeja sin nada abierto. */
  backPath: string;
  /** Quien consulta. */
  userId: string;
  now: Date;
  mentionPath: MentionPath;
};

/** Lo que pasó, completo y con aquello a lo que contesta. */
export function Reading({
  notification: { id, createdAt, source, message },
  backPath,
  userId,
  now,
  mentionPath,
}: ReadingProps) {
  const { who, did } = describeEvent(source);
  const path = sourcePath(source);

  return (
    <div className="mx-auto flex w-full max-w-190 flex-col px-5 pt-3 pb-28 @2xl:px-10 md:pb-16 @3xl:pt-9">
      <Link
        href={backPath}
        className={cn(
          buttonVariants({ variant: "ghost", size: "lg" }),
          "-ml-2 self-start pr-3 pl-2 font-normal @3xl:hidden",
        )}
      >
        <ArrowLeftIcon aria-hidden className="text-muted-foreground" />
        <span>
          <span className="sr-only">Volver a </span>
          Notificaciones
        </span>
      </Link>
      <p className="mt-4 text-sm text-muted-foreground @3xl:mt-0">
        <span className="font-medium text-foreground">{who}</span> {did} ·{" "}
        <time dateTime={createdAt} title={formatDateTime(createdAt)}>
          {formatWhen(createdAt, now)}
        </time>
      </p>
      <h2
        id={READING_TITLE_ID}
        tabIndex={-1}
        className="mt-1 text-[1.4375rem]/[1.875rem] font-semibold tracking-[-0.01em] text-balance wrap-anywhere outline-none @2xl:text-[1.75rem]/9"
      >
        {notificationTitle(source)}
      </h2>

      <div className="mt-8 flex flex-col gap-6">
        {message?.inReplyTo && (
          <InReplyTo inReplyTo={message.inReplyTo} userId={userId} />
        )}
        <Turn avatar={<EventAvatar source={source} className={AVATAR_CLASS} />}>
          {source.kind === "moderation" ? (
            <>
              <p className="flex min-h-9 items-center text-sm font-medium">
                Motivo
              </p>
              <p className="wrap-anywhere whitespace-pre-line">
                {source.reason}
              </p>
            </>
          ) : (
            <p className="flex min-h-9 items-center text-sm">
              <MemberLink member={source.actor} />
            </p>
          )}
          {message && (
            <>
              <Markdown
                text={message.body}
                idPrefix={`notification-${id}`}
                headingLevel={3}
                mentionPath={mentionPath}
              />
              <AttachmentList files={message.attachments} />
            </>
          )}
          {path && (
            <Link
              href={path}
              className={cn(
                buttonVariants({
                  variant: message ? "default" : "outline",
                  size: "lg",
                }),
                "mt-6 px-3.5",
              )}
            >
              {message ? "Abrir y responder" : "Abrir la publicación"}
            </Link>
          )}
        </Turn>
      </div>
    </div>
  );
}

const AVATAR_CLASS = "size-9 text-[0.8125rem]";

function InReplyTo({
  inReplyTo: { author, isPost, text },
  userId,
}: {
  inReplyTo: NonNullable<NotificationMessage["inReplyTo"]>;
  userId: string;
}) {
  return (
    <Turn avatar={<MemberAvatar member={author} className={AVATAR_CLASS} />} hasLine>
      <p className="flex min-h-9 items-center text-sm text-muted-foreground">
        {author.id === userId ? (
          isPost ? "Tu publicación" : "Tu mensaje"
        ) : (
          <MemberLink member={author} />
        )}
      </p>
      <p className="text-[0.9375rem]/6 text-pretty wrap-anywhere text-foreground/80">
        {text ?? "Mensaje eliminado"}
      </p>
    </Turn>
  );
}

function Turn({
  avatar,
  hasLine = false,
  children,
}: {
  avatar: ReactNode;
  /** Une este mensaje con el que le contesta. */
  hasLine?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 @2xl:gap-x-4">
      <div className="flex flex-col items-center gap-2">
        {avatar}
        {hasLine && (
          <span aria-hidden className="-mb-4 w-0.5 flex-1 rounded-full bg-border" />
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
