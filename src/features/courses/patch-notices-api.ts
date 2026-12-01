import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
export interface PatchNotice {
  id: string;
  revisionId: string;
  title: string;
  message: string;
  severity: "INFO" | "WARNING" | "CRITICAL";
  requiresAction: boolean;
  publishedAt: string;
}
export const patchNoticesApi = {
  list(courseId: string, query: PageQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<PatchNotice>>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/patch-notices`,
      { query },
    );
  },
  markRead(noticeId: string) {
    return authenticatedApiRequest<void>(
      `/api/v1/patch-notices/${encodeURIComponent(noticeId)}/read`,
      { method: "POST" },
    );
  },
};
