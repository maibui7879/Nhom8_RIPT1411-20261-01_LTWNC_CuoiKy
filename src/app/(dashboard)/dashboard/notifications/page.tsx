import { requireUser } from "@/lib/require-user";
import { unstable_rethrow } from "next/navigation";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData } from "@/lib/types";
import type { Notification } from "@/features/notifications/api";
import { paths } from "@/route/paths";
import { NotificationInbox } from "@/features/notifications/notification-inbox";

export const metadata = { title: "Thông báo" };

async function loadInbox() {
  const signal = AbortSignal.timeout(2000);
  try {
    const [list, unread] = await Promise.all([
      serverApiRequest<ApiResponse<PageData<Notification>>>(
        "/api/v1/notifications",
        {
          query: { page: 1, limit: 15, unreadOnly: false },
          signal,
        },
      ),
      serverApiRequest<ApiResponse<{ count: number }>>(
        "/api/v1/notifications/unread-count",
        { signal },
      ),
    ]);
    return { data: list.data, count: unread.data.count };
  } catch (error) {
    unstable_rethrow(error);
    // Retain the browser's session refresh and retry path.
    return null;
  }
}

export default async function NotificationsPage() {
  const [user, initial] = await Promise.all([
    requireUser(paths.notifications),
    loadInbox(),
  ]);
  return <NotificationInbox key={user.id} role={user.role} initial={initial} />;
}
