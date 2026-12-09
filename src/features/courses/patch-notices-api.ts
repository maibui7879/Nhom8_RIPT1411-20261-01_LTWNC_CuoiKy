import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type {
  EnrollmentRestartAvailability,
  EnrollmentSnapshotData,
} from "@/lib/contracts/enrollment";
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
  restartAvailability(courseId: string) {
    return authenticatedApiRequest<ApiResponse<EnrollmentRestartAvailability>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/enrollments/restart`,
    );
  },
  restart(courseId: string, enrollmentId: string) {
    return authenticatedApiRequest<ApiResponse<EnrollmentSnapshotData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(enrollmentId)}/restart`,
      { method: "POST" },
    );
  },
};
