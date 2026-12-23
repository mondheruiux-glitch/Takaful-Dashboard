import type { StaffRole } from "@/lib/takaful/actors";
import type { NotificationItem } from "@/lib/takaful/notifications-data";
import { canAccessRoute, matchRoute } from "@/navigation/sidebar/routes";

/** Semantic tones by type; the seeded `color` field stays in the data but isn't used for display. */
export const NOTIFICATION_TONE: Record<NotificationItem["type"], string> = {
  claim: "bg-blue-500/10 text-blue-800 dark:text-blue-300",
  certificate: "bg-violet-500/10 text-violet-800 dark:text-violet-300",
  payment: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  document: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  participant: "bg-rose-500/10 text-rose-800 dark:text-rose-300",
  pool: "bg-muted text-muted-foreground",
};

export const NOTIFICATION_TYPE_LABEL: Record<NotificationItem["type"], string> = {
  claim: "Claims",
  certificate: "Certificates",
  payment: "Payments",
  document: "Documents",
  participant: "Participants",
  pool: "Pool",
};

/** A notification's link, only if the page exists and this role can open it. */
export function notificationHref(n: NotificationItem, role: StaffRole) {
  const route = matchRoute(n.link);
  return route?.built && canAccessRoute(role, route) ? n.link : undefined;
}
