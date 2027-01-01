import { ArrowRightIcon, ClockIcon } from "lucide-react";
import Link from "next/link";
import { postPath } from "@/features/posts/paths";
import { getPendingQuestions } from "@/features/posts/queries";
import { hasWaitedLong } from "@/features/posts/waiting";
import { formatElapsed } from "@/lib/format-elapsed";

/** La pregunta que más lleva sin respuesta, si ya pasó al menos un día. */
export async function WaitingQuestion() {
  const {
    oldest: [oldest],
  } = await getPendingQuestions();
  if (!oldest) return null;
  const now = new Date();
  if (!hasWaitedLong(oldest.createdAt, now)) return null;

  return (
    <Link
      href={postPath(oldest.id)}
      className="mx-3 mt-2 mb-3 block w-58 shrink-0 rounded-xl p-3 text-sm ring-1 ring-sidebar-border transition-[background-color,opacity] outline-none ring-inset hover:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-ring rail:invisible rail:opacity-0 [@media(max-height:720px)]:hidden"
    >
      <span className="flex items-center gap-2 text-[0.8125rem] text-status-pending">
        <ClockIcon aria-hidden className="size-4 stroke-[1.75]" />
        {formatElapsed(oldest.createdAt, now)} sin respuesta
        <ArrowRightIcon
          aria-hidden
          className="ml-auto size-4 stroke-[1.75] text-sidebar-muted"
        />
      </span>
      <span className="mt-1.5 line-clamp-2 break-words text-sidebar-foreground">
        {oldest.title}
      </span>
    </Link>
  );
}
