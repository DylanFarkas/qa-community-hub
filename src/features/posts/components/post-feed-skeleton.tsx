import { Loading, Skeleton } from "@/components/skeleton";

/** Reserva el lugar de la lista mientras llega. */
export function PostFeedSkeleton() {
  return (
    <div>
      <Loading className="flex flex-col gap-4">
        <PostCardSkeleton hasAnswer />
        <PostCardSkeleton />
        <PostCardSkeleton hasAnswer />
      </Loading>
    </div>
  );
}

/** Las medidas de PostCard: quién publica y, si la hay, su respuesta. */
function PostCardSkeleton({ hasAnswer = false }: { hasAnswer?: boolean }) {
  return (
    <div className="@container rounded-[18px] bg-card ring-1 ring-sidebar-border">
      <div className="flex flex-col gap-6 p-4 @lg:p-6">
        <div className="flex gap-3 @lg:gap-4">
          <div className="flex flex-col items-center gap-2">
            <Avatar />
            {hasAnswer && (
              <div className="-mb-5 w-0.5 flex-1 rounded-full bg-border" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-9 items-center gap-2">
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-2.5 w-24" />
              </div>
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="mt-4 h-5 w-4/5" />
            <Skeleton className="mt-4 h-3.5 w-full" />
            <Skeleton className="mt-2.5 h-3.5 w-2/3" />
          </div>
        </div>
        {hasAnswer && (
          <div className="flex gap-3 @lg:gap-4">
            <Avatar />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-9 items-center">
                <Skeleton className="h-3 w-40" />
              </div>
              <Skeleton className="mt-1 h-3.5 w-11/12" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Avatar() {
  return <Skeleton className="size-8 shrink-0 rounded-full @lg:size-9" />;
}
