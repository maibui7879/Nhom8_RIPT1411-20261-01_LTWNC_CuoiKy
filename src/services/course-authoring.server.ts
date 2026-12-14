import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import { ApiClientError } from "@/lib/api-client";
import type {
  AuthoringData,
  EditorQuiz,
  CourseRevision,
} from "@/features/courses/authoring-types";
import type { CourseOutline } from "@/features/courses/learning-types";
import type { ApiResponse, AuthUser, Course, PageData } from "@/lib/types";

export async function getInstructorCourse(courseId: string) {
  const { data } = await serverApiRequest<ApiResponse<Course>>(
    `/api/v1/instructor/courses/${encodeURIComponent(courseId)}`,
  );
  return data;
}

export async function findOwnedCourse(courseId: string, user: AuthUser) {
  if (user.role !== "INSTRUCTOR" || user.status === "INACTIVE") return null;
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return null;
  try {
    const data = await getInstructorCourse(courseId);
    return data.instructorId === user.id ? data : null;
  } catch (error) {
    if (error instanceof ApiClientError && [403, 404].includes(error.status))
      return null;
    throw error;
  }
}

export async function getOwnedRevision(courseId: string, revisionId: string) {
  const { data } = await serverApiRequest<ApiResponse<CourseRevision>>(
    `/api/v1/course-revisions/${encodeURIComponent(revisionId)}`,
  );
  if (data.courseId !== courseId)
    throw new ApiClientError(
      "Bản sửa không thuộc khóa học.",
      404,
      "NOT_FOUND",
      undefined,
      undefined,
      undefined,
    );
  return data;
}

export async function listOwnedRevisions(courseId: string, page: number) {
  return (
    await serverApiRequest<ApiResponse<PageData<CourseRevision>>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/revisions`,
      { query: { page, limit: 15 } },
    )
  ).data;
}

export async function loadCourseAuthoring(
  course: Course,
  revisionId?: string,
): Promise<AuthoringData> {
  let revision: CourseRevision | null = null;
  if (revisionId) {
    revision = await getOwnedRevision(course.id, revisionId);
  } else if (course.status === "PUBLISHED") {
    let rejected: CourseRevision | null = null;
    for (let page = 1; ; page++) {
      const { data } = await serverApiRequest<
        ApiResponse<PageData<CourseRevision>>
      >(`/api/v1/courses/${encodeURIComponent(course.id)}/revisions`, {
        query: { page, limit: 100 },
      });
      revision =
        data.items.find((row) => ["DRAFT", "IN_REVIEW"].includes(row.status)) ??
        null;
      rejected ??=
        data.items.find(
          (row) =>
            row.status === "REJECTED" &&
            row.baseContentVersion === course.contentVersion,
        ) ?? null;
      if (revision || page * data.limit >= data.total) break;
    }
    revision ??= rejected;
  }
  const { data: outline } = await serverApiRequest<ApiResponse<CourseOutline>>(
    revision
      ? `/api/v1/course-revisions/${encodeURIComponent(revision.id)}/outline`
      : `/api/v1/courses/${encodeURIComponent(course.id)}/outline`,
  );
  return { course, outline, revision };
}

// The gateway enforces instructor access on both requests. Keep the legacy
// outline loader for older Course deployments and post-save refreshes.
export async function preloadEditor(
  courseId: string,
  revisionId?: string,
): Promise<AuthoringData> {
  const [response, quizzes] = await Promise.all([
    serverApiRequest<ApiResponse<AuthoringData | Course>>(
      "/api/v1/instructor/courses/" + courseId,
      { query: { editor: true, revisionId } },
    ),
    serverApiRequest<ApiResponse<PageData<EditorQuiz>>>(
      "/api/v1/quizzes/mine",
      { query: { editor: true, courseId, page: 1, limit: 20 } },
    )
      .then((r) => r.data.items)
      .catch(() => undefined),
  ]);
  const data = response.data;
  const initial =
    "outline" in data ? data : await loadCourseAuthoring(data, revisionId);
  return { ...initial, quizzes };
}
