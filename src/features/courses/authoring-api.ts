"use client";
import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type { AuthoringData } from "./authoring-types";
import type { VersionRequest } from "@/lib/contracts/pagination";
import type {
  CreateChapterRequest,
  UpdateChapterRequest,
  CreateLessonRequest,
  UpdateLessonRequest,
  CreateLearningItemRequest,
  UpdateLearningItemRequest,
  UpdateCourseRequest,
  RevisionVersionRequest,
  RevisionReorderRequest,
  CreateCourseRevisionRequest,
  ChapterData,
  LessonData,
  LearningItemData,
  CourseData,
  CourseRevisionData,
  CourseCompletionPolicy,
  UpdateCompletionPolicyRequest,
} from "@/lib/contracts/course";
export type { AuthoringData } from "./authoring-types";

export function createCourseRevision(
  courseId: string,
  body: CreateCourseRevisionRequest,
) {
  return authenticatedApiRequest<ApiResponse<CourseRevisionData>>(
    `/api/v1/courses/${encodeURIComponent(courseId)}/revisions`,
    { method: "POST", body },
  );
}

type AuthoringMutationData =
  | ChapterData
  | LessonData
  | LearningItemData
  | CourseData
  | CourseRevisionData
  | CourseCompletionPolicy;

export async function loadAuthoring(
  courseId: string,
  revisionId?: string,
): Promise<AuthoringData> {
  const response = await fetch(
    `/api/course-authoring/${encodeURIComponent(courseId)}${revisionId ? `?revisionId=${encodeURIComponent(revisionId)}` : ""}`,
    { cache: "no-store", credentials: "same-origin" },
  );
  if (!response.ok)
    throw new Error(
      "Không tải được giáo trình mới nhất. Hãy tải lại trang trước khi chỉnh sửa tiếp.",
    );
  return response.json();
}
export type AuthoringMutationResult = ApiResponse<AuthoringMutationData> | void;
export type ContentOrderTarget = {
  kind: "chapters" | "lessons" | "items";
  parentId: string;
};
export const authoringApi = {
  createChapter(courseId: string, body: CreateChapterRequest) {
    return authenticatedApiRequest<ApiResponse<ChapterData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/chapters`,
      { method: "POST", body },
    );
  },
  updateChapter(chapterId: string, body: UpdateChapterRequest) {
    return authenticatedApiRequest<ApiResponse<ChapterData>>(
      `/api/v1/chapters/${encodeURIComponent(chapterId)}`,
      { method: "PATCH", body },
    );
  },
  deleteChapter(chapterId: string, body: RevisionVersionRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/chapters/${encodeURIComponent(chapterId)}`,
      { method: "DELETE", body },
    );
  },
  reorderChapters(courseId: string, body: RevisionReorderRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/chapters/order`,
      { method: "PUT", body },
    );
  },
  createLesson(chapterId: string, body: CreateLessonRequest) {
    return authenticatedApiRequest<ApiResponse<LessonData>>(
      `/api/v1/chapters/${encodeURIComponent(chapterId)}/lessons`,
      { method: "POST", body },
    );
  },
  updateLesson(lessonId: string, body: UpdateLessonRequest) {
    return authenticatedApiRequest<ApiResponse<LessonData>>(
      `/api/v1/lessons/${encodeURIComponent(lessonId)}`,
      { method: "PATCH", body },
    );
  },
  deleteLesson(lessonId: string, body: RevisionVersionRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/lessons/${encodeURIComponent(lessonId)}`,
      { method: "DELETE", body },
    );
  },
  reorderLessons(chapterId: string, body: RevisionReorderRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/chapters/${encodeURIComponent(chapterId)}/lessons/order`,
      { method: "PUT", body },
    );
  },
  createItem(lessonId: string, body: CreateLearningItemRequest) {
    return authenticatedApiRequest<ApiResponse<LearningItemData>>(
      `/api/v1/lessons/${encodeURIComponent(lessonId)}/items`,
      { method: "POST", body },
    );
  },
  updateItem(itemId: string, body: UpdateLearningItemRequest) {
    return authenticatedApiRequest<ApiResponse<LearningItemData>>(
      `/api/v1/learning-items/${encodeURIComponent(itemId)}`,
      { method: "PATCH", body },
    );
  },
  deleteItem(itemId: string, body: RevisionVersionRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/learning-items/${encodeURIComponent(itemId)}`,
      { method: "DELETE", body },
    );
  },
  reorderItems(lessonId: string, body: RevisionReorderRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/lessons/${encodeURIComponent(lessonId)}/items/order`,
      { method: "PUT", body },
    );
  },
  updateCourse(courseId: string, body: UpdateCourseRequest) {
    return authenticatedApiRequest<ApiResponse<CourseData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}`,
      { method: "PATCH", body },
    );
  },
  updateCompletionPolicy(
    courseId: string,
    body: UpdateCompletionPolicyRequest,
    revisionId?: string,
  ) {
    return authenticatedApiRequest<ApiResponse<CourseCompletionPolicy>>(
      revisionId
        ? `/api/v1/course-revisions/${encodeURIComponent(revisionId)}/completion-policy`
        : `/api/v1/courses/${encodeURIComponent(courseId)}/completion-policy`,
      { method: "PUT", body },
    );
  },
  submitCourseReview(courseId: string, body: VersionRequest) {
    return authenticatedApiRequest<ApiResponse<CourseData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/submit-review`,
      { method: "POST", body },
    );
  },
  checkReviewReadiness(courseId: string, revisionId?: string) {
    const resource = revisionId ? "course-revisions" : "courses";
    return authenticatedApiRequest<void>(
      `/api/v1/${resource}/${encodeURIComponent(revisionId ?? courseId)}/review-readiness`,
    );
  },
  submitRevisionReview(revisionId: string, body: VersionRequest) {
    return authenticatedApiRequest<ApiResponse<CourseRevisionData>>(
      `/api/v1/course-revisions/${encodeURIComponent(revisionId)}/submit-review`,
      { method: "POST", body },
    );
  },
};
