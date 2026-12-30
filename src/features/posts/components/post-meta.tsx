import {
  CheckIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  LightbulbIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  POST_KIND_LABELS,
  QUESTION_STATUS_LABELS,
  type QuestionStatus,
} from "@/features/posts/labels";
import type { PostSummary } from "@/features/posts/queries";
import { formatElapsed } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<QuestionStatus, string> = {
  pending: "border-status-pending/40 text-status-pending",
  in_conversation: "border-status-active/40 text-status-active",
  solved: "border-status-solved/40 text-status-solved",
};

const PROGRESS = {
  pending: { Icon: CircleDashedIcon, className: "text-status-pending" },
  in_conversation: { Icon: CircleDotIcon, className: "text-status-active" },
  solved: { Icon: CircleCheckIcon, className: "text-status-solved" },
};

/** En qué va una pregunta, como el resultado de una prueba; o que es un aporte. */
export function PostStatus({
  post: { status, createdAt },
  now,
}: {
  post: Pick<PostSummary, "status" | "createdAt">;
  now: Date;
}) {
  const { Icon, className } = status
    ? PROGRESS[status]
    : { Icon: LightbulbIcon, className: "text-muted-foreground" };
  return (
    <span
      className={cn(
        "inline-flex items-start gap-1.5 align-top text-[13px]/5",
        className,
      )}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 stroke-[1.75]" />
      {status === "pending"
        ? `Sin respuesta hace ${formatElapsed(createdAt, now)}`
        : status
          ? QUESTION_STATUS_LABELS[status]
          : POST_KIND_LABELS.contribution}
    </span>
  );
}

/** Tipo, estado y categoría de una publicación. */
export function PostClassification({
  post,
}: {
  post: Pick<PostSummary, "kind" | "status" | "category">;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Badge variant={post.kind === "question" ? "default" : "secondary"}>
        {POST_KIND_LABELS[post.kind]}
      </Badge>
      {post.status && (
        <Badge variant="outline" className={STATUS_STYLES[post.status]}>
          {post.status === "solved" && <CheckIcon aria-hidden />}
          {QUESTION_STATUS_LABELS[post.status]}
        </Badge>
      )}
      {post.category.name}
    </div>
  );
}

/** Cuánto lleva esperando una pregunta pendiente. */
export function WaitingTime({
  post,
  now,
}: {
  post: Pick<PostSummary, "status" | "createdAt">;
  now: Date;
}) {
  if (post.status !== "pending") return null;
  return (
    <span className="text-status-pending">
      {" · "}
      {`Sin respuesta hace ${formatElapsed(post.createdAt, now)}`}
    </span>
  );
}

export function PostTags({ tags }: Pick<PostSummary, "tags">) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Etiquetas" className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="outline">{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}
