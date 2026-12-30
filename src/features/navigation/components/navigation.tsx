import { requireActiveUser } from "@/features/auth/session";
import { Dock, DockPanel } from "@/features/navigation/components/dock";
import {
  Sidebar,
  SidebarPanel,
} from "@/features/navigation/components/sidebar";
import { UnreadNotificationsProvider } from "@/features/notifications/components/unread-notifications";
import { getUnreadNotifications } from "@/features/notifications/queries";
import { listCategories } from "@/features/posts/queries";

/** Menú de la aplicación: lateral, o una barra inferior en el móvil. */
export async function Navigation() {
  const [user, unread, categories] = await Promise.all([
    requireActiveUser(),
    getUnreadNotifications(),
    listCategories(),
  ]);

  return (
    <UnreadNotificationsProvider userId={user.id} unread={unread}>
      <Sidebar user={user} categories={categories} />
      <Dock user={user} />
    </UnreadNotificationsProvider>
  );
}

/** Reserva el lugar del menú mientras se comprueba la sesión. */
export function NavigationFallback() {
  return (
    <>
      <SidebarPanel />
      <DockPanel />
    </>
  );
}
