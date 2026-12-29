import { Suspense } from "react";
import { AdminNav } from "@/features/admin/admin-nav";
import { requireActiveUser } from "@/features/auth/session";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <Suspense>
        <Sections />
      </Suspense>
      {children}
    </>
  );
}

/** A los demás, estas páginas les parecen no existir. */
async function Sections() {
  const user = await requireActiveUser();
  return user.role === "admin" && <AdminNav />;
}
