import "server-only";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type {
  AdminModeratedCourseData,
  CourseData,
  CourseCompletionPolicy,
  CourseOutlineData,
  CourseRevisionData,
  CourseRevisionChangesPreview,
  MyCourseReviewData,
  MyCourseReviewQuery,
} from "@/lib/contracts/course";

export const courseReviewServer = {
  async previewRevisionChanges(
    revisionId: string,
  ): Promise<CourseRevisionChangesPreview> {
    return (
      await serverApiRequest<ApiResponse<CourseRevisionChangesPreview>>(
        `/api/v1/course-revisions/${encodeURIComponent(revisionId)}/changes/preview`,
      )
    ).data;
  },
  async getCompletionPolicy(
    courseId: string,
    revisionId?: string,
  ): Promise<CourseCompletionPolicy> {
    const resource = revisionId ? "course-revisions" : "courses";
    return (
      await serverApiRequest<ApiResponse<CourseCompletionPolicy>>(
        `/api/v1/${resource}/${encodeURIComponent(revisionId ?? courseId)}/completion-policy`,
      )
    ).data;
  },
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
