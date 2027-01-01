import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Loading, Skeleton } from "@/components/skeleton";
import { WaitingArt } from "@/features/posts/components/waiting-art";
import {
  answerPath,
  feedPath,
  PENDING_PATH,
  postPath,
} from "@/features/posts/paths";
import type { PendingQuestions, Topic } from "@/features/posts/queries";
import { hasWaitedLong } from "@/features/posts/waiting";
import { formatWhen } from "@/lib/format-elapsed";

const MAX_WAITING = 2;

type ExplorePanelProps = {
  pending: PendingQuestions;
  topics: Topic[];
  now: Date;
  /** Quien consulta. */
  userId: string;
};

/** Junto al muro: preguntas que esperan respuesta y los temas más usados. */
export function ExplorePanel({
  pending: { count, oldest },
  topics,
  now,
  userId,
}: ExplorePanelProps) {
  // La primera ya está en el menú si lleva más de un día.
  const isFirstInMenu = oldest[0] && hasWaitedLong(oldest[0].createdAt, now);
  const waiting = oldest.slice(isFirstInMenu ? 1 : 0).slice(0, MAX_WAITING);

  return (
    <>
      {waiting.length > 0 && (
        <section
          aria-labelledby="waiting-title"
          className="mb-7 overflow-hidden rounded-2xl bg-card shadow-[0_1px_2px_oklch(0.2_0.02_255/4%)] ring-1 ring-sidebar-border dark:shadow-none"
        >
          <WaitingArt />
          <div className="p-5">
            <h2
              id="waiting-title"
              className="text-lg/6 font-semibold tracking-tight"
            >
              Esperan respuesta
            </h2>
            <ul>
              {waiting.map(({ id, title, createdAt, authorId }) => (
                <li key={id} className="border-b border-sidebar-border">
                  <Link
                    href={authorId === userId ? postPath(id) : answerPath(id)}
                    className="block rounded-sm py-4 text-sm/5 font-medium underline-offset-3 outline-none hover:text-link hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="mb-1 block text-[0.8125rem] font-normal text-status-pending first-letter:uppercase">
                      {formatWhen(createdAt, now)}
                    </span>
                    <span className="line-clamp-3 wrap-anywhere">{title}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={PENDING_PATH}
              className="mt-4 inline-flex items-center gap-2 rounded-sm text-[0.8125rem] font-medium text-link underline-offset-3 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver pendientes ({count})
              <ArrowRightIcon aria-hidden className="size-4 stroke-[1.75]" />
            </Link>
          </div>
        </section>
      )}
      {topics.length > 0 && (
        <section aria-labelledby="topics-title" className="px-1">
          <h2 id="topics-title" className="mb-3 text-base font-semibold">
            Explorar por tema
          </h2>
          <ul className="flex flex-wrap gap-2">
            {topics.map(({ slug, name }) => (
              <li key={slug} className="max-w-full">
                <Link
                  href={feedPath(null, { tag: slug })}
                  className="flex h-8 items-center gap-1 rounded-lg bg-card px-2.5 text-[0.8125rem] text-foreground/80 ring-1 ring-sidebar-border transition-colors outline-none ring-inset hover:text-link hover:ring-link/40 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span aria-hidden className="text-muted-foreground">
                    #
                  </span>
                  <span className="truncate">{name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function ExplorePanelSkeleton() {
  return (
    <Loading className="flex flex-col gap-7">
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-sidebar-border">
        <Skeleton className="aspect-480/216 rounded-none" />
        <div className="flex flex-col gap-4 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 px-1">
        {["w-24", "w-20", "w-28", "w-16"].map((width) => (
          <Skeleton key={width} className={`h-8 rounded-lg ${width}`} />
        ))}
      </div>
    </Loading>
  );
}
