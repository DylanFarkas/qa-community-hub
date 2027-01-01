import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  LightbulbIcon,
} from "lucide-react";
import {
  POST_KIND_LABELS,
  QUESTION_STATUS_LABELS,
} from "@/features/posts/labels";
import type { PostSummary } from "@/features/posts/queries";
import { formatElapsed } from "@/lib/format-elapsed";
import { cn } from "@/lib/utils";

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
        "inline-flex items-start gap-1.5 align-top text-[0.8125rem]/5",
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
