import { quizApi } from "@/features/quiz/api";
import type {
  InstructorQuizQuery,
  UpdateQuizRequest,
  CreateQuestionRequest,
  UpdateQuestionRequest,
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
};
