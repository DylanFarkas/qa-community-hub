"use client";

import { Count } from "@/features/navigation/components/count";
import { useUnreadCount } from "@/features/notifications/components/unread-notifications";

export function UnreadCount() {
  return <Count value={useUnreadCount()} label="sin leer" isPersonal />;
}
