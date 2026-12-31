import type { Metadata } from "next";
import { Suspense } from "react";
import { ActivityPanel } from "@/features/activity/components/activity-panel";
import { getActivity } from "@/features/activity/queries";
import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSkeleton } from "@/features/admin/components/admin-skeleton";
import { requireAdmin } from "@/features/auth/session";

export const metadata: Metadata = { title: "Actividad" };

export default function ActivityPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <ActivityOverview />
    </Suspense>
  );
}

async function ActivityOverview() {
  await requireAdmin();
  const activity = await getActivity();

  return (
    <>
      <AdminHeader title="Actividad" />
      <ActivityPanel activity={activity} />
    </>
  );
}
