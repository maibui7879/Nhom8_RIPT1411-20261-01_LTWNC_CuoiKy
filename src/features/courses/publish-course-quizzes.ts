import { quizApi } from "@/features/quiz/api";
import type { CourseOutlineData } from "@/lib/contracts/course";

/** Publish every Quiz referenced by the course before course review submission. */
export async function publishReferencedQuizzes(outline: CourseOutlineData) {
  const quizIds = new Set<string>();

  for (const chapter of outline.chapters) {
    if (chapter.endSectionQuiz) quizIds.add(chapter.endSectionQuiz.quizId);
    for (const lesson of chapter.lessons) {
      for (const item of lesson.items) {
        if (item.type === "QUIZ") quizIds.add(item.quizId);
      }
    }
  }

  for (const quizId of quizIds) {
    const { data: quiz } = await quizApi.get(quizId);
    if (quiz.status === "DRAFT") {
      await quizApi.publish(quiz.id, { expectedVersion: quiz.version });
    }
  }
}
