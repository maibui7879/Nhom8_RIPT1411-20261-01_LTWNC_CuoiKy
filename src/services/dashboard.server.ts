import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";

import type { LearningDashboardData } from "@/lib/contracts/learning";
import type { UserSummary } from "@/lib/contracts/identity";
import type { AdminRoleRequestData } from "@/features/users/types";
export type LearningDashboard = LearningDashboardData;

export const dashboardServer = {
  async student(includeChapters = false) {
    return (
      await serverApiRequest<ApiResponse<LearningDashboard>>(
        "/api/v1/learning/me/dashboard",
        {
          query: includeChapters ? { includeChapters: "true" } : undefined,
          signal: AbortSignal.timeout(20_000),
        },
      )
    ).data;
  },
  async instructor() {
    return (
      await serverApiRequest<ApiResponse<PageData<Course>>>(
        "/api/v1/instructor/courses",
        { query: { page: 1, limit: 6 } },
      )
    ).data;
  },
  async instructorCounts() {
    const results = await Promise.allSettled(
      ["PUBLISHED", "IN_REVIEW", "DRAFT"].map((status) =>
        serverApiRequest<ApiResponse<PageData<Course>>>(
          "/api/v1/instructor/courses",
          { query: { status, page: 1, limit: 1 } },
        ).then((response) => response.data.total),
      ),
    );
    return results.map((result) =>
      result.status === "fulfilled" ? result.value : null,
    );
  },
  async admin() {
    const results = await Promise.allSettled([
      serverApiRequest<ApiResponse<PageData<UserSummary>>>(
        "/api/v1/admin/users",
        {
          query: { page: 1, limit: 1 },
        },
      ).then((r) => r.data.total),
      serverApiRequest<ApiResponse<AdminRoleRequestData[]>>(
        "/api/v1/admin/users/role-requests",
        { query: { status: "PENDING" } },
      ).then((r) => r.data.length),
      serverApiRequest<ApiResponse<PageData<Course>>>(
        "/api/v1/admin/courses/review-queue",
        { query: { page: 1, limit: 1 } },
      ).then((r) => r.data.total),
    ]);
    return results.map((result) =>
      result.status === "fulfilled" ? result.value : null,
    );
  },
};
