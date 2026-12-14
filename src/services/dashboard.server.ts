import { cache } from "react";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";

import type { EnrolledCourseData } from "@/lib/contracts/course";
import type { LearningDashboardData } from "@/lib/contracts/learning";
import type { UserSummary } from "@/lib/contracts/identity";
import type { AdminRoleRequestData } from "@/features/users/types";
export type LearningDashboard = LearningDashboardData;
const instructorStatuses = ["PUBLISHED", "IN_REVIEW", "DRAFT"] as const;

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
  async enrolledCourses() {
    const byEnrollment = new Map<string, EnrolledCourseData>();
    const signal = AbortSignal.timeout(3000);
    const limit = 100;
    for (let page = 1; ; page++) {
      const { data } = await serverApiRequest<
        ApiResponse<PageData<EnrolledCourseData>>
      >("/api/v1/enrollments/me", { query: { page, limit }, signal });
      for (const row of data.items) {
        if (row.enrollment.status !== "CANCELLED")
          byEnrollment.set(row.enrollment.enrollmentId, row);
      }
      if (!data.items.length || page * limit >= data.total) return byEnrollment;
    }
  },
  async instructor() {
    const { data } = await serverApiRequest<ApiResponse<PageData<Course>>>(
      "/api/v1/instructor/courses",
      { query: { page: 1, limit: 20 } },
    );
    // Only count locally when this page contains the entire instructor catalog.
    const counts =
      data.items.length === data.total
        ? instructorStatuses.map(
            (status) =>
              data.items.filter((course) => course.status === status).length,
          )
        : await dashboardServer.instructorCounts();
    return { items: data.items.slice(0, 6), total: data.total, counts };
  },
  async instructorCounts() {
    const results = await Promise.allSettled(
      instructorStatuses.map((status) =>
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
  // Share the preload with AdminOverview only during this server render.
  admin: cache(async () => {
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
  }),
};
