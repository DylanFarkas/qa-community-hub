import {
  ImageIcon,
  MessageSquareReplyIcon,
  MessagesSquareIcon,
  SquarePenIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { MemberLink } from "@/features/members/components/member-link";
import type {
  ModerationAction,
  ModerationTarget,
} from "@/features/moderation/queries";
import { postPath } from "@/features/posts/paths";
import { formatDateTime } from "@/lib/format-date";

const TARGETS: Record<ModerationTarget, { label: string; Icon: LucideIcon }> = {
  post: { label: "Publicación", Icon: SquarePenIcon },
  answer: { label: "Respuesta", Icon: MessageSquareReplyIcon },
  comment: { label: "Comentario", Icon: MessagesSquareIcon },
  photo: { label: "Fotografía", Icon: ImageIcon },
};

export function ModerationLog({ actions }: { actions: ModerationAction[] }) {
  return (
    <ul aria-label="Contenido retirado">
      {actions.map(
        ({ id, target, author, moderator, post, reason, createdAt }) => {
          const { label, Icon } = TARGETS[target];
          return (
            <li
              key={id}
              className="flex gap-4 border-t border-sidebar-border py-5"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
              >
                <Icon className="size-4.5 stroke-[1.75]" />
              </span>
              <div className="min-w-0 wrap-anywhere">
                <p>
                  <span className="font-medium">{label}</span> de{" "}
                  <MemberLink member={author} />
                  {post && (
                    <>
                      {" en "}
                      <Link
                        href={postPath(post.id)}
                        className="underline underline-offset-3"
                      >
                        {post.title}
                      </Link>
                    </>
                  )}
                </p>
                <p className="mt-1 whitespace-pre-line text-foreground/80">
                  {reason}
                </p>
                <p className="mt-1 text-[0.8125rem]/5 text-muted-foreground">
                  {moderator && `${moderator.fullName} · `}
                  <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>
                </p>
              </div>
            </li>
          );
        },
      )}
    </ul>
  );
}
