import type {
  CompleteItemRequest,
  CompleteLessonRequest,
  SaveResumeRequest,
} from "@/lib/contracts/learning";
import { learningApi } from "@/features/learning/api";
import { unwrapApiResponse } from "./api-result";
import type { PageQuery } from "@/lib/types";
import type { LearningAnalyticsQuery } from "@/lib/contracts/learning";

export const learningService = {
  async getDashboard() {
    return unwrapApiResponse(learningApi.getDashboard());
  },

  async getCourseProgress(courseId: string) {
    return unwrapApiResponse(learningApi.getCourseProgress(courseId));
  },

  async getLessonProgress(lessonId: string) {
    return unwrapApiResponse(learningApi.getLessonProgress(lessonId));
  },

  async completeLesson(lessonId: string, input: CompleteLessonRequest) {
    return unwrapApiResponse(learningApi.completeLesson(lessonId, input));
  },

  async completeItem(itemId: string, input: CompleteItemRequest) {
    return unwrapApiResponse(learningApi.completeItem(itemId, input));
  },

  async getResume(courseId: string) {
    return unwrapApiResponse(learningApi.getResume(courseId));
  },

  async saveResume(courseId: string, input: SaveResumeRequest) {
    return unwrapApiResponse(learningApi.saveResume(courseId, input));
  },

  async getRecommendations(query?: PageQuery) {
    return unwrapApiResponse(learningApi.getRecommendations(query));
  },

  async getMyCertificates(query?: PageQuery) {
    return unwrapApiResponse(learningApi.getMyCertificates(query));
  },

  downloadCertificate(certificateId: string) {
    return learningApi.downloadCertificate(certificateId);
  },

  async verifyCertificate(code: string) {
    return unwrapApiResponse(learningApi.verifyCertificate(code));
  },

  async getQuizScores(courseId: string, mine = true, query?: PageQuery) {
    return unwrapApiResponse(learningApi.getQuizScores(courseId, mine, query));
  },

  async getInstructorLearners(
    courseId: string,
    query?: { page?: number; limit?: number },
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorLearners(courseId, query),
    );
  },

  async getInstructorAnalytics(
    courseId: string,
    query?: LearningAnalyticsQuery,
  ) {
    return unwrapApiResponse(
      learningApi.getInstructorAnalytics(courseId, query),
    );
  },
};
