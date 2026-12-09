import { quizApi } from "@/features/quiz/api";
import type {
  InstructorQuizQuery,
  UpdateQuizRequest,
  CreateQuestionRequest,
  UpdateQuestionRequest,
  AttemptQuery,
  SaveAnswersRequest,
  SubmitAttemptRequest,
  QuizAttemptSummaryData,
} from "@/lib/contracts/quiz";
import type { PageQuery } from "@/lib/contracts/pagination";
import { unwrapApiResponse } from "./api-result";
import { loadQuizQuestions } from "@/features/quiz/authoring-api";

export const quizService = {
  listMine(query: InstructorQuizQuery, signal?: AbortSignal) {
    return unwrapApiResponse(quizApi.listMine(query, signal));
  },
  get(quizId: string) {
    return unwrapApiResponse(quizApi.get(quizId));
  },
  update(quizId: string, body: UpdateQuizRequest) {
    return unwrapApiResponse(quizApi.update(quizId, body));
  },
  publish(quizId: string, expectedVersion: number) {
    return unwrapApiResponse(quizApi.publish(quizId, { expectedVersion }));
  },
  listQuestions(quizId: string, query: PageQuery) {
    return unwrapApiResponse(quizApi.listQuestions(quizId, query));
  },
  loadQuestions: loadQuizQuestions,
  createQuestion(quizId: string, body: CreateQuestionRequest) {
    return unwrapApiResponse(quizApi.createQuestion(quizId, body));
  },
  updateQuestion(questionId: string, body: UpdateQuestionRequest) {
    return unwrapApiResponse(quizApi.updateQuestion(questionId, body));
  },
  removeQuestion(questionId: string, expectedVersion: number) {
    return quizApi.removeQuestion(questionId, { expectedVersion });
  },
  startAttempt(quizId: string, key: string, signal?: AbortSignal) {
    return unwrapApiResponse(quizApi.startAttempt(quizId, key, signal));
  },
  getAttempt(attemptId: string) {
    return unwrapApiResponse(quizApi.getAttempt(attemptId));
  },
  listMyAttempts(query: AttemptQuery) {
    return unwrapApiResponse(quizApi.listMyAttempts(query));
  },
  async loadMyAttempts(quizId?: string) {
    const items: QuizAttemptSummaryData[] = [];
    for (let page = 1; ; page++) {
      const { data } = await quizApi.listMyAttempts({
        quizId,
        page,
        limit: 100,
      });
      items.push(...data.items);
      if (page * data.limit >= data.total) return items;
    }
  },
  saveAnswers(attemptId: string, body: SaveAnswersRequest) {
    return unwrapApiResponse(quizApi.saveAnswers(attemptId, body));
  },
  submitAttempt(attemptId: string, body: SubmitAttemptRequest, key: string) {
    return unwrapApiResponse(quizApi.submitAttempt(attemptId, body, key));
  },
  getResult(attemptId: string) {
    return unwrapApiResponse(quizApi.getResult(attemptId));
  },
  getReview(attemptId: string) {
    return unwrapApiResponse(quizApi.getReview(attemptId));
  },
};
