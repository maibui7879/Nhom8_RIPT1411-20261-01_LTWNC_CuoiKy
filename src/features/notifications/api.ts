import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";

import type { NotificationType } from "@/lib/contracts/notification-event";
export type { NotificationType } from "@/lib/contracts/notification-event";

export interface Notification {
  id: string;
  courseId: string | null;
  revisionId: string | null;
  resourceId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
}

export const notificationsApi = {
  list(query?: PageQuery & { unreadOnly?: boolean }) {
    return authenticatedApiRequest<ApiResponse<PageData<Notification>>>(
      "/api/v1/notifications",
      { query },
    );
  },

  getUnreadCount() {
    return authenticatedApiRequest<ApiResponse<{ count: number }>>(
      "/api/v1/notifications/unread-count",
      {},
    );
  },

  markAsRead(notificationId: string) {
    return authenticatedApiRequest<ApiResponse<Notification>>(
      `/api/v1/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: "PUT" },
    );
  },
};
