import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";
import type { InstructorCourseQuery } from "@/lib/contracts/course";
import {
  instructorStatuses,
  type InstructorStatus,
} from "@/features/courses/instructor-query";

export async function loadInstructorCourses(query: InstructorCourseQuery) {
  const statuses = Object.keys(instructorStatuses) as InstructorStatus[];
  const [response, results] = await Promise.all([
    serverApiRequest<ApiResponse<PageData<Course>>>(
      "/api/v1/instructor/courses",
      { query },
    ),
    Promise.allSettled(
      statuses.map(async (status) => {
        const { data } = await serverApiRequest<ApiResponse<PageData<Course>>>(
          "/api/v1/instructor/courses",
          { query: { search: query.search, status, page: 1, limit: 1 } },
        );
        return data.total;
      }),
    ),
  ]);
  const counts = Object.fromEntries(
    statuses.map((status, i) => [
      status,
      results[i].status === "fulfilled" ? results[i].value : null,
    ]),
  ) as Record<InstructorStatus, number | null>;
  return {
    courses: response.data,
    counts,
    total: results.every((r) => r.status === "fulfilled")
      ? results.reduce(
          (sum, r) => sum + (r.status === "fulfilled" ? r.value : 0),
          0,
        )
      : null,
  };
}
