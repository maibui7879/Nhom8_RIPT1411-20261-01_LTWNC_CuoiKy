import { apiRequest, authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type {
  CourseData,
  AdminModeratedCourseData,
  ModerateCourseRequest,
  CourseRatingReviewData,
  WriteCourseRatingReviewRequest,
  CourseRatingSummaryData,
  DiscussionData,
  DiscussionQuery,
  CreateDiscussionRequest,
  UpdateDiscussionRequest,
  PinDiscussionRequest,
} from "@/lib/contracts/course";
import type {
  CourseReportData,
  CreateCourseReportRequest,
  CourseReportQuery,
  UpdateCourseReportRequest,
} from "@/lib/contracts/course-report";
import type { VersionRequest } from "@/lib/contracts/pagination";
const id = encodeURIComponent;
export const courseModerationApi = {
  getAdminCourse(courseId: string) {
    return authenticatedApiRequest<ApiResponse<AdminModeratedCourseData>>(
      `/api/v1/admin/courses/${id(courseId)}`,
    );
  },
  suspend(courseId: string, body: ModerateCourseRequest) {
    return authenticatedApiRequest<ApiResponse<CourseData>>(
      `/api/v1/admin/courses/${id(courseId)}/suspend`,
      { method: "POST", body },
    );
  },
  unsuspend(courseId: string, body: ModerateCourseRequest) {
    return authenticatedApiRequest<ApiResponse<CourseData>>(
      `/api/v1/admin/courses/${id(courseId)}/unsuspend`,
      { method: "POST", body },
    );
  },
  getRating(courseId: string) {
    return apiRequest<ApiResponse<CourseRatingSummaryData>>(
      `/api/v1/courses/${id(courseId)}/rating`,
    );
  },
  listReviews(courseId: string, query?: PageQuery) {
    return apiRequest<ApiResponse<PageData<CourseRatingReviewData>>>(
      `/api/v1/courses/${id(courseId)}/learner-reviews`,
      { query },
    );
  },
  getMyReview(courseId: string) {
    return authenticatedApiRequest<ApiResponse<CourseRatingReviewData>>(
      `/api/v1/courses/${id(courseId)}/learner-reviews/me`,
    );
  },
  createReview(courseId: string, body: WriteCourseRatingReviewRequest) {
    return authenticatedApiRequest<ApiResponse<CourseRatingReviewData>>(
      `/api/v1/courses/${id(courseId)}/learner-reviews`,
      { method: "POST", body },
    );
  },
  updateReview(courseId: string, body: WriteCourseRatingReviewRequest) {
    return authenticatedApiRequest<ApiResponse<CourseRatingReviewData>>(
      `/api/v1/courses/${id(courseId)}/learner-reviews/me`,
      { method: "PATCH", body },
    );
  },
  deleteReview(courseId: string) {
    return authenticatedApiRequest<void>(
      `/api/v1/courses/${id(courseId)}/learner-reviews/me`,
      { method: "DELETE" },
    );
  },
  report(courseId: string, body: CreateCourseReportRequest) {
    return authenticatedApiRequest<ApiResponse<CourseReportData>>(
      `/api/v1/courses/${id(courseId)}/reports`,
      { method: "POST", body },
    );
  },
  listMyReports(query?: CourseReportQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<CourseReportData>>>(
      "/api/v1/reports/me",
      { query },
    );
  },
  listReports(query?: CourseReportQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<CourseReportData>>>(
      "/api/v1/admin/course-reports",
      { query },
    );
  },
  getReport(reportId: string) {
    return authenticatedApiRequest<ApiResponse<CourseReportData>>(
      `/api/v1/admin/course-reports/${id(reportId)}`,
    );
  },
  reviewReport(reportId: string, body: UpdateCourseReportRequest) {
    return authenticatedApiRequest<ApiResponse<CourseReportData>>(
      `/api/v1/admin/course-reports/${id(reportId)}`,
      { method: "PATCH", body },
    );
  },
};
export const discussionsApi = {
  list(courseId: string, query?: DiscussionQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<DiscussionData>>>(
      `/api/v1/courses/${id(courseId)}/discussions`,
      { query },
    );
  },
  create(courseId: string, body: CreateDiscussionRequest) {
    return authenticatedApiRequest<ApiResponse<DiscussionData>>(
      `/api/v1/courses/${id(courseId)}/discussions`,
      { method: "POST", body },
    );
  },
  update(discussionId: string, body: UpdateDiscussionRequest) {
    return authenticatedApiRequest<ApiResponse<DiscussionData>>(
      `/api/v1/discussions/${id(discussionId)}`,
      { method: "PATCH", body },
    );
  },
  remove(discussionId: string, body: VersionRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/discussions/${id(discussionId)}`,
      { method: "DELETE", body },
    );
  },
  pin(discussionId: string, body: PinDiscussionRequest) {
    return authenticatedApiRequest<ApiResponse<DiscussionData>>(
      `/api/v1/discussions/${id(discussionId)}/pin`,
      { method: "PUT", body },
    );
  },
};
