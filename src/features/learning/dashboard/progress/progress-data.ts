import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type {
  CourseChapterAccessData,
  LearningDashboardData,
} from "@/lib/contracts/learning";

export async function readProgressDashboard(
  viewerId: string,
  signal: AbortSignal,
) {
  const { data } = await authenticatedApiRequest<
    ApiResponse<LearningDashboardData>
  >("/api/v1/learning/me/dashboard", {
    query: { includeChapters: "true" },
    signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
  });
  const seen = new Set<string>();
  for (const course of data.courses) {
    if (course.userId !== viewerId || seen.has(course.courseId))
      throw new Error("Invalid progress owner or duplicate course");
    seen.add(course.courseId);
  }
  return data;
}

export async function readProgressChapters(
  courseId: string,
  signal: AbortSignal,
) {
  return (
    await authenticatedApiRequest<ApiResponse<CourseChapterAccessData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/chapters/access`,
      { signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]) },
    )
  ).data;
}
