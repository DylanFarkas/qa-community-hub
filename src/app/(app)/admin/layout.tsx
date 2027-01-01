import { Suspense } from "react";
import { countPendingAccounts } from "@/features/accounts/queries";
import { AdminTabs } from "@/features/admin/components/admin-tabs";
import { requireActiveUser } from "@/features/auth/session";
import { PostSheet } from "@/features/posts/components/post-sheet";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <PostSheet as="section" className="block">
      <div className="mx-auto w-full max-w-220 px-5 pt-4 pb-28 md:pb-16 @2xl:px-10 @2xl:pt-10">
        <Suspense fallback={<div aria-hidden className={TABS_SPACE_CLASS} />}>
          <Tabs />
        </Suspense>
        {children}
      </div>
    </PostSheet>
  );
}

/** Lo que ocupan las pestañas, para que la página no salte cuando llegan. */
const TABS_SPACE_CLASS =
  "mb-5 h-9 md:not-in-data-[sidebar=collapsed]:hidden @2xl:mb-6";

/** A los demás, estas páginas les parecen no existir. */
async function Tabs() {
  const user = await requireActiveUser();
  if (user.role !== "admin") return null;
  return <AdminTabs pendingAccounts={await countPendingAccounts()} />;
}
