import { requireUser } from "@/lib/require-user";
import { paths } from "@/route/paths";
import { NotificationInbox } from "@/features/notifications/notification-inbox";

export const metadata = { title: "Thông báo" };

export default async function NotificationsPage() {
  const user = await requireUser(paths.notifications);
  return <NotificationInbox key={user.id} role={user.role} />;
}
