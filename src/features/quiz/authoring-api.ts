import { authenticatedApiRequest } from "@/lib/api-client";
import type { ApiResponse } from "@/lib/types";
import type {
  CourseSkillData,
  CourseSkillsData,
  CreateCourseSkillRequest,
} from "@/lib/contracts/learning";
import type { QuestionAuthoringDTO } from "@/lib/contracts/quiz";
import { quizApi } from "./api";

export async function loadQuizQuestions(
  quizId: string,
): Promise<QuestionAuthoringDTO[]> {
  const items: QuestionAuthoringDTO[] = [];
  for (let page = 1; ; page++) {
    const { data } = await quizApi.listQuestions(quizId, { page, limit: 100 });
    items.push(...data.items);
    if (page * data.limit >= data.total) return items;
  }
}
export const quizSkillsApi = {
  list(courseId: string, view: "LEARNING" | "MANAGEMENT" = "MANAGEMENT") {
    return authenticatedApiRequest<ApiResponse<CourseSkillsData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/skills`,
      { query: { view } },
    );
  },
  create(courseId: string, body: CreateCourseSkillRequest) {
    return authenticatedApiRequest<ApiResponse<CourseSkillData>>(
      `/api/v1/learning/courses/${encodeURIComponent(courseId)}/skills`,
      { method: "POST", body },
    );
  },
};
