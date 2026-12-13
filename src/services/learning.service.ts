import type {
  CompleteItemRequest,
  CompleteLessonRequest,
  SaveResumeRequest,
} from "@/lib/contracts/learning";
import { learningApi } from "@/features/learning/api";
import { unwrapApiResponse } from "./api-result";
import type { PageQuery } from "@/lib/types";
import type {
  LearningAnalyticsQuery,
  LearningReportDateQuery,
} from "@/lib/contracts/learning";

export const learningService = {
  async getDashboard() {
    return unwrapApiResponse(learningApi.getDashboard());
  },

  async getCourseProgress(courseId: string, signal?: AbortSignal) {
    return unwrapApiResponse(learningApi.getCourseProgress(courseId, signal));
  },

  async getLessonProgress(
    lessonId: string,
    courseId?: string,
    contentVersion?: number,
  ) {
    return unwrapApiResponse(
      learningApi.getLessonProgress(lessonId, courseId, contentVersion),
    );
  },

  async completeLesson(
    lessonId: string,
    input: CompleteLessonRequest,
    signal?: AbortSignal,
    courseId?: string,
  ) {
    return unwrapApiResponse(
      learningApi.completeLesson(lessonId, input, signal, courseId),
    );
  },

  async completeItem(
    itemId: string,
    input: CompleteItemRequest,
    signal?: AbortSignal,
    courseId?: string,
  ) {
    return unwrapApiResponse(
      learningApi.completeItem(itemId, input, signal, courseId),
    );
  },

  async getResume(courseId: string) {
    return unwrapApiResponse(learningApi.getResume(courseId));
  },

  async getChapterAccess(courseId: string) {
    return unwrapApiResponse(learningApi.getChapterAccess(courseId));
  },

  async saveResume(
    courseId: string,
    input: SaveResumeRequest,
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(learningApi.saveResume(courseId, input, signal));
  },

  async getRecommendations(query?: PageQuery, signal?: AbortSignal) {
    return unwrapApiResponse(learningApi.getRecommendations(query, signal));
  },

  async getMyCertificates(query?: PageQuery, signal?: AbortSignal) {
    return unwrapApiResponse(learningApi.getMyCertificates(query, signal));
  },

  async issueCertificate(courseId: string, key: string, signal?: AbortSignal) {
    return unwrapApiResponse(
      learningApi.issueCertificate(courseId, key, signal),
    );
  },

  downloadCertificate(certificateId: string, signal?: AbortSignal) {
    return learningApi.downloadCertificate(certificateId, signal);
  },

  async verifyCertificate(code: string, signal?: AbortSignal) {
    return unwrapApiResponse(learningApi.verifyCertificate(code, signal));
  },

  async getQuizScores(
    courseId: string,
    mine = true,
    query?: PageQuery,
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(
      learningApi.getQuizScores(courseId, mine, query, signal),
    );
  },

  async getInstructorLearners(
    courseId: string,
    query?: { page?: number; limit?: number },
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorLearners(courseId, query, signal),
    );
  },

  async getInstructorLearner(
    courseId: string,
    userId: string,
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorLearner(courseId, userId, signal),
    );
  },

  async getInstructorStatistics(
    courseId: string,
    query?: LearningReportDateQuery,
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorStatistics(courseId, query, signal),
    );
  },

  async getInstructorWeakSkills(courseId: string, signal?: AbortSignal) {
    return unwrapApiResponse(
      learningApi.getInstructorWeakSkills(courseId, signal),
    );
  },

  async getInstructorAnalytics(
    courseId: string,
    query?: LearningAnalyticsQuery,
    signal?: AbortSignal,
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorAnalytics(courseId, query, signal),
    );
  },
};
