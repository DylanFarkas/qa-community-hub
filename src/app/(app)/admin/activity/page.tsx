import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityPanel } from "@/features/activity/components/activity-panel";
import { getActivity } from "@/features/activity/queries";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Actividad" };

export default function ActivityPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}
    >
      <ActivityOverview />
    </Suspense>
  );
}

async function ActivityOverview() {
  await requireAdmin();
  const activity = await getActivity();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold tracking-tight">Actividad</h1>
      <ActivityPanel activity={activity} />
    </div>
  );
}
