import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { TabsSkeleton } from "@/components/skeleton";
import { requireActiveUser } from "@/features/auth/session";
import { PostFeed } from "@/features/posts/components/post-feed";
import { PostFeedSkeleton } from "@/features/posts/components/post-feed-skeleton";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import { parseCursor } from "@/features/posts/cursor";
import type { PostOrder } from "@/features/posts/order";
import { pendingPath } from "@/features/posts/paths";
import { listPosts } from "@/features/posts/queries";

type Props = PageProps<"/pending">;

export const metadata: Metadata = { title: "Preguntas pendientes" };

const ORDERS: { order: PostOrder; label: string }[] = [
  { order: "oldest", label: "Más antiguas primero" },
  { order: "newest", label: "Más recientes primero" },
];

export default function PendingPage({ searchParams }: Props) {
  return (
    <div className="mx-auto flex max-w-180 flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Preguntas pendientes
        </h1>
        <p className="text-muted-foreground">
          Todavía esperan la respuesta de otra persona.
        </p>
      </div>
      <Suspense
        fallback={
          <>
            <TabsSkeleton widths={["w-44", "w-44"]} />
            <PostFeedSkeleton />
          </>
        }
      >
        <PendingQuestions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PendingQuestions({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireActiveUser();
  const params = await searchParams;
  const cursor = parseCursor(params.cursor);
  const order = params.order === "newest" ? "newest" : "oldest";

  return (
    <>
      <nav aria-label="Orden" className="flex flex-wrap gap-0.5">
        {ORDERS.map((option) => (
          <Link
            key={option.order}
            href={pendingPath(option.order, null)}
            aria-current={option.order === order ? "true" : undefined}
            className={TAB_CLASS}
          >
            {option.label}
          </Link>
        ))}
      </nav>
      <PostFeed
        page={await listPosts({ cursor, order, status: "pending" })}
        userId={user.id}
        order={order}
        isFirstPage={!cursor}
        pathFor={(next) => pendingPath(order, next)}
        empty={
          <EmptyState
            title="No hay preguntas pendientes"
            description="Todas tienen respuesta"
          />
        }
      />
    </>
  );
}
