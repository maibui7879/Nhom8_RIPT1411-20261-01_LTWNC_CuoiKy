import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, Course, PageData } from "@/lib/types";

export const discussionsServer = {
  async listInstructorCourses(page: number) {
    return (
      await serverApiRequest<ApiResponse<PageData<Course>>>(
        "/api/v1/instructor/courses",
        { query: { page, limit: 12 } },
      )
    ).data;
  },
  async getInstructorCourse(courseId: string) {
    return (
      await serverApiRequest<ApiResponse<Course>>(
        `/api/v1/instructor/courses/${encodeURIComponent(courseId)}`,
      )
    ).data;
  },
};
