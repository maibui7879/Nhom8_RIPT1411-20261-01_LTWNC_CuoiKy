import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, Course, PageData } from "@/lib/types";
import type { PublicUserProfile } from "@/lib/contracts/identity";
import type { CourseOutlineData } from "@/lib/contracts/course";
import type { QuizData } from "@/lib/contracts/quiz";

export type ReportCourse = Pick<Course, "id" | "title" | "status">;
export type ReportQuizRef = { quizId: string; assessmentVersion: number };
export const reportQuizKey = (quiz: ReportQuizRef) =>
  `${quiz.quizId}:${quiz.assessmentVersion}`;

export function reportSignal(signal: AbortSignal) {
  return AbortSignal.any([signal, AbortSignal.timeout(25_000)]);
}

export function publishedCoursesQuery(page: number, search: string) {
  return {
    page,
    limit: 20,
    status: "PUBLISHED",
    search: search || undefined,
    sort: "title",
    direction: "asc",
  };
}

export const reportsApi = {
  async quizNames(
    courseId: string,
    quizzes: ReportQuizRef[],
    signal: AbortSignal,
  ) {
    const names: Record<string, string> = {};
    const ids = [...new Set(quizzes.map((quiz) => quiz.quizId))];
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(ids.length, 4) }, async () => {
        while (next < ids.length) {
          const quizId = ids[next++];
          signal.throwIfAborted();
          try {
            const { data } = await authenticatedApiRequest<
              ApiResponse<QuizData>
            >(`/api/v1/quizzes/${encodeURIComponent(quizId)}`, {
              signal: reportSignal(signal),
            });
            if (
              data.id === quizId &&
              data.courseId === courseId &&
              data.title.trim()
            )
              names[
                reportQuizKey({
                  quizId,
                  assessmentVersion: data.assessmentVersion,
                })
              ] = data.title.trim();
          } catch (error) {
            signal.throwIfAborted();
            if (
              error instanceof Error &&
              "status" in error &&
              error.status === 401
            )
              throw error;
          }
        }
      }),
    );
    // Older versions or mock Quiz providers may only have a named Course item.
    // Match the exact quiz/version; never attach the current title to another version.
    if (quizzes.some((quiz) => !names[reportQuizKey(quiz)])) {
      try {
        const { data } = await authenticatedApiRequest<
          ApiResponse<CourseOutlineData>
        >(`/api/v1/courses/${encodeURIComponent(courseId)}/outline`, {
          signal: reportSignal(signal),
        });
        if (data.courseId === courseId)
          for (const chapter of data.chapters)
            for (const lesson of chapter.lessons)
              for (const item of lesson.items)
                if (item.type === "QUIZ" && item.title.trim()) {
                  const key = reportQuizKey(item);
                  if (quizzes.some((quiz) => reportQuizKey(quiz) === key))
                    names[key] ??= item.title.trim();
                }
      } catch (error) {
        signal.throwIfAborted();
        if (error instanceof Error && "status" in error && error.status === 401)
          throw error;
      }
    }
    return names;
  },
  async courses(page: number, search: string, signal: AbortSignal) {
    return (
      await authenticatedApiRequest<ApiResponse<PageData<Course>>>(
        "/api/v1/instructor/courses",
        {
          query: publishedCoursesQuery(page, search),
          signal: reportSignal(signal),
        },
      )
    ).data;
  },
  async course(id: string, signal: AbortSignal) {
    return (
      await authenticatedApiRequest<ApiResponse<Course>>(
        `/api/v1/instructor/courses/${encodeURIComponent(id)}`,
        { signal: reportSignal(signal) },
      )
    ).data;
  },
  async profiles(
    ids: string[],
    signal: AbortSignal,
    onProfile?: (profile: PublicUserProfile) => void,
  ) {
    const profiles: Record<string, PublicUserProfile> = {};
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(ids.length, 4) }, async () => {
        while (next < ids.length) {
          const id = ids[next++];
          signal.throwIfAborted();
          try {
            const result = await authenticatedApiRequest<
              ApiResponse<PublicUserProfile>
            >(`/api/v1/users/${encodeURIComponent(id)}`, {
              signal: reportSignal(signal),
            });
            signal.throwIfAborted();
            if (result.data.id !== id) continue;
            profiles[id] = result.data;
            onProfile?.(result.data);
          } catch (error) {
            signal.throwIfAborted();
            // Public profile may be unavailable; progress remains useful by user ID.
            if (
              error instanceof Error &&
              "status" in error &&
              error.status === 401
            )
              throw error;
          }
        }
      }),
    );
    return profiles;
  },
};
