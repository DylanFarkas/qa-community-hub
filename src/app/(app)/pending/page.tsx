import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { PostFeed } from "@/features/posts/components/post-feed";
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Preguntas pendientes
        </h1>
        <p className="text-muted-foreground">
          Todavía esperan la respuesta de otra persona.
        </p>
      </div>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
      >
        <PendingQuestions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PendingQuestions({ searchParams }: Pick<Props, "searchParams">) {
  await requireActiveUser();
  const params = await searchParams;
  const cursor = parseCursor(params.cursor);
  const order = params.order === "newest" ? "newest" : "oldest";

  return (
    <>
      <nav aria-label="Orden" className="flex flex-wrap gap-4 text-sm">
        {ORDERS.map((option) => (
          <Link
            key={option.order}
            href={pendingPath(option.order, null)}
            aria-current={option.order === order ? "true" : undefined}
            className="text-muted-foreground underline-offset-4 hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground aria-[current]:underline"
          >
            {option.label}
          </Link>
        ))}
      </nav>
      <PostFeed
        page={await listPosts({ cursor, order, status: "pending" })}
        order={order}
        isFirstPage={!cursor}
        pathFor={(next) => pendingPath(order, next)}
        emptyMessage="No hay preguntas pendientes. Todas tienen respuesta."
      />
    </>
  );
}
