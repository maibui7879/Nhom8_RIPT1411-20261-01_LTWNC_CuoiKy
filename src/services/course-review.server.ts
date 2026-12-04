import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type {
  AdminModeratedCourseData,
  CourseData,
  CourseOutlineData,
  CourseReviewData,
  CourseRevisionData,
  MyCourseReviewData,
  MyCourseReviewQuery,
} from "@/lib/contracts/course";

export const courseReviewServer = {
  async listMyReviews(
    query: MyCourseReviewQuery,
  ): Promise<PageData<MyCourseReviewData>> {
    return (
      await serverApiRequest<ApiResponse<PageData<MyCourseReviewData>>>(
        "/api/v1/admin/courses/my-reviews",
        { query },
      )
    ).data;
  },
  async listQueue(query: PageQuery): Promise<PageData<CourseData>> {
    return (
      await serverApiRequest<ApiResponse<PageData<CourseData>>>(
        "/api/v1/admin/courses/review-queue",
        { query },
      )
    ).data;
  },
  async getCourse(courseId: string): Promise<AdminModeratedCourseData> {
    return (
      await serverApiRequest<ApiResponse<AdminModeratedCourseData>>(
        `/api/v1/admin/courses/${encodeURIComponent(courseId)}`,
      )
    ).data;
  },
  async getOutline(courseId: string): Promise<CourseOutlineData> {
    return (
      await serverApiRequest<ApiResponse<CourseOutlineData>>(
        `/api/v1/courses/${encodeURIComponent(courseId)}/outline`,
      )
    ).data;
  },
  async getRevision(revisionId: string): Promise<CourseRevisionData> {
    return (
      await serverApiRequest<ApiResponse<CourseRevisionData>>(
        `/api/v1/course-revisions/${encodeURIComponent(revisionId)}`,
      )
    ).data;
  },
  async getRevisionOutline(revisionId: string): Promise<CourseOutlineData> {
    return (
      await serverApiRequest<ApiResponse<CourseOutlineData>>(
        `/api/v1/course-revisions/${encodeURIComponent(revisionId)}/outline`,
      )
    ).data;
  },
  async listHistory(
    courseId: string,
    query: PageQuery,
  ): Promise<PageData<CourseReviewData>> {
    return (
      await serverApiRequest<ApiResponse<PageData<CourseReviewData>>>(
        `/api/v1/courses/${encodeURIComponent(courseId)}/reviews`,
        { query },
      )
    ).data;
  },
  async listRevisions(
    courseId: string,
    query: PageQuery,
  ): Promise<PageData<CourseRevisionData>> {
    return (
      await serverApiRequest<ApiResponse<PageData<CourseRevisionData>>>(
        `/api/v1/courses/${encodeURIComponent(courseId)}/revisions`,
        { query },
      )
    ).data;
  },
};
