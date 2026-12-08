import type {
  ChapterOutline,
  CourseOutlineData,
  LessonOutline,
} from "@/lib/contracts/course";
import type { QuizData } from "@/lib/contracts/quiz";

interface QuizPosition {
  chapter: ChapterOutline;
  lesson: LessonOutline | null;
  inherited: boolean;
}

export function resolveQuizPosition(
  quiz: QuizData,
  outline: CourseOutlineData,
): QuizPosition | null {
  if (outline.courseId !== quiz.courseId) return null;

  const chapter = outline.chapters.find((row) => row.id === quiz.chapterId);
  if (chapter) {
    if (quiz.placement === "SECTION_END")
      return { chapter, lesson: null, inherited: false };

    const lesson = chapter.lessons.find((row) => row.id === quiz.lessonId);
    if (lesson) return { chapter, lesson, inherited: false };
  }

  // Revisions clone chapter/lesson IDs while retaining Quiz references. Resolve
  // the display location without rewriting the Quiz's original authoring IDs.
  const matches: QuizPosition[] = [];
  for (const row of outline.chapters) {
    if (quiz.placement === "SECTION_END") {
      const reference = row.endSectionQuiz;
      if (
        reference?.quizId === quiz.id &&
        reference.assessmentVersion === quiz.assessmentVersion
      )
        matches.push({ chapter: row, lesson: null, inherited: true });
    } else {
      for (const lesson of row.lessons) {
        if (
          lesson.items.some(
            (item) =>
              item.type === "QUIZ" &&
              item.quizId === quiz.id &&
              item.assessmentVersion === quiz.assessmentVersion,
          )
        )
          matches.push({ chapter: row, lesson, inherited: true });
      }
    }
  }

  // Multiple references are ambiguous; never pick a chapter by title or order.
  return matches.length === 1 ? matches[0] : null;
}
