import type {
  LearningDashboardData,
  CourseSkillsData,
  CourseProgressData,
  LessonProgressData,
  ItemProgressData,
  LearningResumeData,
  RecommendationData,
  CertificateData,
  CertificateVerificationData,
  LearningAnalyticsData,
  CompleteLessonRequest,
  CompleteItemRequest,
  SaveResumeRequest,
  LearningStatisticsData,
  LearningWeakSkillsData,
  LearningReportDateQuery,
} from "@/lib/contracts/learning";
import type {
  LearnerAssessmentSummary,
  LearnerProgressSummary,
  LearnerProgressDetail,
} from "@/lib/contracts/reporting";
import type { PageData } from "@/lib/types";
import type {
  CourseChapterAccessData,
  LearningAnalyticsQuery,
} from "@/lib/contracts/learning";
import { apiRequest, authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageQuery } from "@/lib/types";

export const learningApi = {
  getCourseSkills(courseId: string, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<CourseSkillsData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/skills`,
      { query: { view: "LEARNING" }, signal },
    );
  },
  getDashboard() {
    return authenticatedApiRequest<ApiResponse<LearningDashboardData>>(
      "/api/v1/learning/me/dashboard",
      {},
    );
  },

  getCourseProgress(courseId: string, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<CourseProgressData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/progress`,
      { signal },
    );
  },

  getLessonProgress(
    lessonId: string,
    courseId?: string,
    contentVersion?: number,
  ) {
    return authenticatedApiRequest<ApiResponse<LessonProgressData>>(
      `/api/v1/learning/lessons/${encodeURIComponent(lessonId)}/progress`,
      { ...(courseId ? { query: { courseId, contentVersion } } : {}) },
    );
  },

  completeLesson(
    lessonId: string,
    input: CompleteLessonRequest,
    signal?: AbortSignal,
    courseId?: string,
  ) {
    return authenticatedApiRequest<ApiResponse<LessonProgressData>>(
      `/api/v1/learning/lessons/${encodeURIComponent(lessonId)}/completion`,
      {
        body: input,
        method: "PUT",
        signal,
        ...(courseId
          ? { query: { courseId, contentVersion: input.contentVersion } }
          : {}),
      },
    );
  },

  completeItem(
    itemId: string,
    input: CompleteItemRequest,
    signal?: AbortSignal,
    courseId?: string,
  ) {
    return authenticatedApiRequest<ApiResponse<ItemProgressData>>(
      `/api/v1/learning/items/${encodeURIComponent(itemId)}/completion`,
      {
        body: input,
        method: "PUT",
        signal,
        ...(courseId
          ? { query: { courseId, contentVersion: input.contentVersion } }
          : {}),
      },
    );
  },

  getResume(courseId: string) {
    return authenticatedApiRequest<ApiResponse<LearningResumeData | null>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/resume`,
      {},
    );
  },

  saveResume(courseId: string, input: SaveResumeRequest, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<LearningResumeData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/resume`,
      { body: input, method: "PUT", signal },
    );
  },

  getChapterAccess(courseId: string) {
    return authenticatedApiRequest<ApiResponse<CourseChapterAccessData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/chapters/access`,
      {},
    );
  },

  getRecommendations(query?: PageQuery, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<PageData<RecommendationData>>>(
      "/api/v1/learning/me/recommendations",
      { query, signal },
    );
  },

  getMyCertificates(query?: PageQuery, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<PageData<CertificateData>>>(
      "/api/v1/learning/me/certificates",
      { query, signal },
    );
  },

  issueCertificate(
    courseId: string,
    idempotencyKey: string,
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<ApiResponse<CertificateData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/certificate`,
      { method: "POST", idempotencyKey, signal },
    );
  },

  downloadCertificate(certificateId: string, signal?: AbortSignal) {
    return authenticatedApiRequest<Blob>(
      `/api/v1/learning/me/certificates/${encodeURIComponent(certificateId)}/download`,
      {
        responseType: "blob",
        signal,
      },
    );
  },

  verifyCertificate(code: string, signal?: AbortSignal) {
    return apiRequest<ApiResponse<CertificateVerificationData>>(
      `/api/v1/certificates/verify/${encodeURIComponent(code)}`,
      { signal },
    );
  },

  getQuizScores(
    courseId: string,
    mine = true,
    query?: PageQuery,
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<
      ApiResponse<PageData<LearnerAssessmentSummary>>
    >(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/${mine ? "me/" : ""}quiz-scores`,
      { query, signal },
    );
  },

  getInstructorLearners(
    courseId: string,
    query?: PageQuery,
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<
      ApiResponse<PageData<LearnerProgressSummary>>
    >(`/api/v1/learning/courses/${encodeURIComponent(courseId)}/learners`, {
      query,
      signal,
    });
  },

  getInstructorLearner(courseId: string, userId: string, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<LearnerProgressDetail>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/learners/${encodeURIComponent(userId)}`,
      { signal },
    );
  },

  getInstructorStatistics(
    courseId: string,
    query?: LearningReportDateQuery,
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<ApiResponse<LearningStatisticsData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/statistics`,
      { query, signal },
    );
  },

  getInstructorWeakSkills(courseId: string, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<LearningWeakSkillsData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/weak-skills`,
      { signal },
    );
  },

  getInstructorAnalytics(
    courseId: string,
    query?: LearningAnalyticsQuery,
    signal?: AbortSignal,
  ) {
    return authenticatedApiRequest<ApiResponse<LearningAnalyticsData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/analytics`,
      { query, signal },
    );
  },
};
