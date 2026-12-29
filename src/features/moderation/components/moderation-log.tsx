import Link from "next/link";
import { MemberLink } from "@/features/members/components/member-link";
import type {
  ModerationAction,
  ModerationTarget,
} from "@/features/moderation/queries";
import { postPath } from "@/features/posts/paths";
import { formatDateTime } from "@/lib/format-date";

const TARGETS: Record<ModerationTarget, string> = {
  post: "Publicación",
  answer: "Respuesta",
  comment: "Comentario",
  photo: "Fotografía",
};

export function ModerationLog({ actions }: { actions: ModerationAction[] }) {
  return (
    <ul aria-label="Contenido retirado" className="divide-y rounded-xl border">
      {actions.map(
        ({ id, target, author, moderator, post, reason, createdAt }) => (
          <li key={id} className="flex flex-col gap-1 p-4">
            <p className="break-words">
              <span className="font-medium">{TARGETS[target]}</span> de{" "}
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
            <p className="break-words whitespace-pre-line">
              Motivo: {reason}
            </p>
            <p className="text-sm text-muted-foreground">
              {moderator && `${moderator.fullName} · `}
              <time dateTime={createdAt}>{formatDateTime(createdAt)}</time>
            </p>
          </li>
        ),
      )}
    </ul>
  );
}
