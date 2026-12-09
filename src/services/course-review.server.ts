import "server-only";
import { cache } from "react";
import { serverApiRequest } from "@/lib/server-api";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type {
  AdminModeratedCourseData,
  CourseData,
  CourseCompletionPolicy,
  CourseOutlineData,
  CourseReviewData,
  CourseRevisionData,
  CourseRevisionChangesPreview,
  MyCourseReviewData,
  MyCourseReviewQuery,
} from "@/lib/contracts/course";
import type { QuestionAuthoringDTO, QuizData } from "@/lib/contracts/quiz";

const getQuizPreview = cache(
  async (courseId: string, quizId: string, assessmentVersion: number) => {
    const path = `/api/v1/quizzes/${encodeURIComponent(quizId)}`;
    const { data: quiz } = await serverApiRequest<ApiResponse<QuizData>>(path);
    if (
      quiz.courseId !== courseId ||
      quiz.assessmentVersion !== assessmentVersion
    )
      return null;
    const questions: QuestionAuthoringDTO[] = [];
    for (let page = 1; ; page++) {
      const { data } = await serverApiRequest<
        ApiResponse<PageData<QuestionAuthoringDTO>>
      >(`${path}/questions`, { query: { page, limit: 50 } });
      questions.push(...data.items);
      if (page * data.limit >= data.total) return { quiz, questions };
    }
  },
);

export const courseReviewServer = {
  getQuizPreview,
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
