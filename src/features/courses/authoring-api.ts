"use client";
import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type { AuthoringData } from "./authoring-types";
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

export type AuthoringMutationBody =
  | CreateChapterRequest
  | UpdateChapterRequest
  | CreateLessonRequest
  | UpdateLessonRequest
  | CreateLearningItemRequest
  | UpdateLearningItemRequest
  | UpdateCourseRequest
  | RevisionVersionRequest
  | RevisionReorderRequest
  | CreateCourseRevisionRequest;
type AuthoringMutationData =
  ChapterData | LessonData | LearningItemData | CourseData | CourseRevisionData;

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
export async function mutateCourseContent(
  path: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body: AuthoringMutationBody,
) {
  return authenticatedApiRequest<ApiResponse<AuthoringMutationData> | void>(
    `/api/v1/${path}`,
    {
      method,
      body,
    },
  );
}
