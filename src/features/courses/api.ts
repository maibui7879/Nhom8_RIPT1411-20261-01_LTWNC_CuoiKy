import type {
  CourseOutlineData,
  InstructorCourseQuery,
  CourseCompletionPolicy,
  UpdateCompletionPolicyRequest,
} from "@/lib/contracts/course";
import type { EnrollmentSnapshotData } from "@/lib/contracts/enrollment";
import type { EnrolledCourseData } from "@/lib/contracts/course";
import { apiRequest, authenticatedApiRequest } from "@/lib/api-client";
import type { CourseReviewData } from "@/lib/contracts/course";
import type { PageQuery, VersionRequest } from "@/lib/contracts/pagination";
import type {
  ApiResponse,
  Course,
  CourseQuery,
  CreateCourseInput,
  PageData,
} from "@/lib/types";

export const coursesApi = {
  getCompletionPolicy(courseId: string, revisionId?: string) {
    return authenticatedApiRequest<ApiResponse<CourseCompletionPolicy>>(
      revisionId
        ? `/api/v1/course-revisions/${encodeURIComponent(revisionId)}/completion-policy`
        : `/api/v1/courses/${encodeURIComponent(courseId)}/completion-policy`,
    );
  },
  updateCompletionPolicy(
    courseId: string,
    body: UpdateCompletionPolicyRequest,
  ) {
    return authenticatedApiRequest<ApiResponse<CourseCompletionPolicy>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/completion-policy`,
      { method: "PUT", body },
    );
  },
  submitReview(courseId: string, body: VersionRequest) {
    return authenticatedApiRequest<ApiResponse<Course>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/submit-review`,
      { method: "POST", body },
    );
  },
  getReviewHistory(courseId: string, query?: PageQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<CourseReviewData>>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/reviews`,
      { query },
    );
  },
  list(query?: CourseQuery, signal?: AbortSignal) {
    return apiRequest<ApiResponse<PageData<Course>>>("/api/v1/courses", {
      query,
      signal,
    });
  },

  get(courseId: string) {
    return apiRequest<ApiResponse<Course>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}`,
    );
  },

  getOutline(courseId: string) {
    return authenticatedApiRequest<ApiResponse<CourseOutlineData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
      {},
    );
  },

  create(input: CreateCourseInput) {
    return authenticatedApiRequest<ApiResponse<Course>, CreateCourseInput>(
      "/api/v1/courses",
      { body: input, method: "POST" },
    );
  },

  update(
    courseId: string,
    input: Partial<CreateCourseInput> & { expectedVersion: number },
  ) {
    return authenticatedApiRequest<ApiResponse<Course>, typeof input>(
      `/api/v1/courses/${encodeURIComponent(courseId)}`,
      { body: input, method: "PATCH" },
    );
  },

  remove(courseId: string, expectedVersion: number) {
    return authenticatedApiRequest<void, { expectedVersion: number }>(
      `/api/v1/courses/${encodeURIComponent(courseId)}`,
      {
        body: { expectedVersion },
        method: "DELETE",
      },
    );
  },

  listInstructorCourses(query?: InstructorCourseQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<Course>>>(
      "/api/v1/instructor/courses",
      { query },
    );
  },

  enroll(courseId: string) {
    return authenticatedApiRequest<ApiResponse<EnrollmentSnapshotData>>(
      `/api/v1/courses/${encodeURIComponent(courseId)}/enrollments`,
      { method: "POST" },
    );
  },

  getMyEnrollments(
    query?: { page?: number; limit?: number },
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<ApiResponse<PageData<EnrolledCourseData>>>(
      "/api/v1/enrollments/me",
      { query, signal },
    );
  },

  cancelEnrollment(enrollmentId: string) {
    return authenticatedApiRequest<void>(
      `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}`,
      { method: "DELETE" },
    );
  },
};
