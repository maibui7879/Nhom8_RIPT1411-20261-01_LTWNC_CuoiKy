import type {
  CourseOutlineData,
  InstructorCourseQuery,
} from "@/lib/contracts/course";
import type { EnrollmentSnapshotData } from "@/lib/contracts/enrollment";
import type { EnrolledCourseData } from "@/lib/contracts/course";
import { apiRequest, authenticatedApiRequest } from "@/lib/api-client";
import type {
  ApiResponse,
  Course,
  CourseQuery,
  CreateCourseInput,
  PageData,
} from "@/lib/types";

export const coursesApi = {
  list(query?: CourseQuery) {
    return apiRequest<ApiResponse<PageData<Course>>>("/api/v1/courses", {
      query,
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
