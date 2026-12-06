import { quizApi } from "@/features/quiz/api";
import type {
  InstructorQuizQuery,
  UpdateQuizRequest,
} from "@/lib/contracts/quiz";
import type { PageQuery } from "@/lib/contracts/pagination";
import { unwrapApiResponse } from "./api-result";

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
  listQuestions(quizId: string, query: PageQuery) {
    return unwrapApiResponse(quizApi.listQuestions(quizId, query));
  },
};
