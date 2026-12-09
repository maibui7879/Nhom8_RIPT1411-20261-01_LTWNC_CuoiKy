import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse, PageData, PageQuery } from "@/lib/types";
import type { VersionRequest } from "@/lib/contracts/pagination";
import type {
  QuizData,
  CreateQuizRequest,
  UpdateQuizRequest,
  QuestionAuthoringDTO,
  CreateQuestionRequest,
  UpdateQuestionRequest,
  StartAttemptData,
  QuizAttemptData,
  SaveAnswersRequest,
  SubmitAttemptRequest,
  AttemptQuery,
  QuizAttemptSummaryData,
  QuizReviewData,
  QuizStatisticsData,
  InstructorQuizListItemData,
  InstructorQuizQuery,
} from "@/lib/contracts/quiz";
import type { QuizResultV2Data } from "@/lib/contracts/quiz-result";
const id = encodeURIComponent;
export const quizApi = {
  listMine(query?: InstructorQuizQuery, signal?: AbortSignal) {
    return authenticatedApiRequest<
      ApiResponse<PageData<InstructorQuizListItemData>>
    >("/api/v1/quizzes/mine", { query, signal });
  },
  get(quizId: string) {
    return authenticatedApiRequest<ApiResponse<QuizData>>(
      `/api/v1/quizzes/${id(quizId)}`,
    );
  },
  create(body: CreateQuizRequest) {
    return authenticatedApiRequest<ApiResponse<QuizData>>("/api/v1/quizzes", {
      method: "POST",
      body,
    });
  },
  update(quizId: string, body: UpdateQuizRequest) {
    return authenticatedApiRequest<ApiResponse<QuizData>>(
      `/api/v1/quizzes/${id(quizId)}`,
      { method: "PATCH", body },
    );
  },
  remove(quizId: string, body: VersionRequest) {
    return authenticatedApiRequest<void>(`/api/v1/quizzes/${id(quizId)}`, {
      method: "DELETE",
      body,
    });
  },
  publish(quizId: string, body: VersionRequest) {
    return authenticatedApiRequest<ApiResponse<QuizData>>(
      `/api/v1/quizzes/${id(quizId)}/publish`,
      { method: "POST", body },
    );
  },
  archive(quizId: string, body: VersionRequest) {
    return authenticatedApiRequest<ApiResponse<QuizData>>(
      `/api/v1/quizzes/${id(quizId)}/archive`,
      { method: "POST", body },
    );
  },
  listQuestions(quizId: string, query?: PageQuery) {
    return authenticatedApiRequest<ApiResponse<PageData<QuestionAuthoringDTO>>>(
      `/api/v1/quizzes/${id(quizId)}/questions`,
      { query },
    );
  },
  createQuestion(quizId: string, body: CreateQuestionRequest) {
    return authenticatedApiRequest<ApiResponse<QuestionAuthoringDTO>>(
      `/api/v1/quizzes/${id(quizId)}/questions`,
      { method: "POST", body },
    );
  },
  updateQuestion(questionId: string, body: UpdateQuestionRequest) {
    return authenticatedApiRequest<ApiResponse<QuestionAuthoringDTO>>(
      `/api/v1/questions/${id(questionId)}`,
      { method: "PATCH", body },
    );
  },
  removeQuestion(questionId: string, body: VersionRequest) {
    return authenticatedApiRequest<void>(
      `/api/v1/questions/${id(questionId)}`,
      { method: "DELETE", body },
    );
  },
  startAttempt(quizId: string, idempotencyKey: string, signal?: AbortSignal) {
    return authenticatedApiRequest<ApiResponse<StartAttemptData>>(
      `/api/v1/quizzes/${id(quizId)}/attempts`,
      { method: "POST", body: {}, idempotencyKey, signal },
    );
  },
  getAttempt(attemptId: string) {
    return authenticatedApiRequest<ApiResponse<StartAttemptData>>(
      `/api/v1/attempts/${id(attemptId)}`,
    );
  },
  saveAnswers(attemptId: string, body: SaveAnswersRequest) {
    return authenticatedApiRequest<ApiResponse<QuizAttemptData>>(
      `/api/v1/attempts/${id(attemptId)}/answers`,
      { method: "PUT", body },
    );
  },
  submitAttempt(
    attemptId: string,
    body: SubmitAttemptRequest,
    idempotencyKey: string,
  ) {
    return authenticatedApiRequest<ApiResponse<QuizResultV2Data>>(
      `/api/v1/attempts/${id(attemptId)}/submit`,
      { method: "POST", body, idempotencyKey },
    );
  },
  listMyAttempts(query?: AttemptQuery) {
    return authenticatedApiRequest<
      ApiResponse<PageData<QuizAttemptSummaryData>>
    >("/api/v1/attempts/me", { query });
  },
  getResult(attemptId: string) {
    return authenticatedApiRequest<ApiResponse<QuizResultV2Data>>(
      `/api/v1/attempts/${id(attemptId)}/result`,
    );
  },
  getReview(attemptId: string) {
    return authenticatedApiRequest<ApiResponse<QuizReviewData>>(
      `/api/v1/attempts/${id(attemptId)}/review`,
    );
  },
  getStatistics(quizId: string) {
    return authenticatedApiRequest<ApiResponse<QuizStatisticsData>>(
      `/api/v1/quizzes/${id(quizId)}/statistics`,
    );
  },
};
