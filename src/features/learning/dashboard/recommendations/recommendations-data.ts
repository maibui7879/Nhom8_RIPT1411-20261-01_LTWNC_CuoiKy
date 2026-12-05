import { ApiClientError, authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type { CourseOutlineData } from "@/lib/contracts/course";
import { learningService } from "@/services/learning.service";
import { paths } from "@/route/paths";
import type {
  DashboardRecommendation,
  RecommendationCourse,
} from "./recommendations.types";

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const reasons = new Set([
  "NEXT_REQUIRED_ITEM",
  "LOW_MASTERY",
  "RETRY_ASSESSMENT",
  "SKILL_PREREQUISITE",
]);

export async function readDashboardRecommendations(
  courses: readonly RecommendationCourse[],
  signal: AbortSignal,
): Promise<DashboardRecommendation[]> {
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(25_000)]);
  const page = await learningService.getRecommendations(
    { page: 1, limit: 3 },
    requestSignal,
  );
  if (
    page.page !== 1 ||
    page.limit !== 3 ||
    !Number.isSafeInteger(page.total) ||
    page.total < 0 ||
    !Array.isArray(page.items) ||
    page.items.length !== Math.min(3, page.total)
  ) {
    throw new Error("Invalid recommendation page");
  }
  const enrolled = new Map(courses.map((course) => [course.courseId, course]));
  const seen = new Set<string>();
  for (const row of page.items) {
    const key = `${row.courseId}:${row.lessonId}:${row.learningItemId ?? ""}`;
    if (
      !uuid.test(row.courseId) ||
      !uuid.test(row.lessonId) ||
      (row.learningItemId !== null && !uuid.test(row.learningItemId)) ||
      !enrolled.has(row.courseId) ||
      !reasons.has(row.reason) ||
      typeof row.explanation !== "string" ||
      !row.explanation.trim() ||
      seen.has(key)
    ) {
      throw new Error("Recommendation scope changed. Refresh the dashboard.");
    }
    seen.add(key);
  }

  // At most three outlines; reuse one response for suggestions in the same course.
  const outlines = new Map<string, CourseOutlineData>();
  await Promise.all(
    [...new Set(page.items.map((row) => row.courseId))].map(
      async (courseId) => {
        try {
          const { data } = await authenticatedApiRequest<
            ApiResponse<CourseOutlineData>
          >(`/api/v1/courses/${encodeURIComponent(courseId)}/outline`, {
            signal: requestSignal,
          });
          if (
            data.courseId === courseId &&
            data.contentVersion === enrolled.get(courseId)!.contentVersion
          ) {
            outlines.set(courseId, data);
          }
        } catch (error) {
          signal.throwIfAborted();
          if (error instanceof ApiClientError && error.status === 401)
            throw error;
          // Keep the server's explanation; never resolve a target from another version.
        }
      },
    ),
  );
  signal.throwIfAborted();
  return page.items.map((recommendation): DashboardRecommendation => {
    const course = enrolled.get(recommendation.courseId)!;
    const fallback: DashboardRecommendation = {
      recommendation,
      courseTitle: course.title,
      title: course.title,
      href: paths.course(course.courseId),
      actionLabel: "Xem khóa học",
    };
    const lesson = outlines
      .get(course.courseId)
      ?.chapters.flatMap((chapter) => chapter.lessons)
      .find(
        (row) =>
          row.id === recommendation.lessonId &&
          row.courseId === course.courseId,
      );
    if (!lesson) return fallback;
    const item = recommendation.learningItemId
      ? lesson.items.find((row) => row.id === recommendation.learningItemId)
      : (lesson.items.find((row) => row.type !== "QUIZ") ?? lesson.items[0]);
    if (
      !item ||
      item.courseId !== course.courseId ||
      item.lessonId !== lesson.id ||
      item.contentVersion !== course.contentVersion
    ) {
      return fallback;
    }
    return {
      recommendation,
      courseTitle: course.title,
      title: recommendation.learningItemId ? item.title : lesson.title,
      href: paths.learn(course.courseId, item.id),
      actionLabel: item.type === "QUIZ" ? "Làm Quiz" : "Ôn bài",
    };
  });
}
