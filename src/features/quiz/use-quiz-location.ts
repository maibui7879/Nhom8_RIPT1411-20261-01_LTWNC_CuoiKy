"use client";

import { useQuery } from "@tanstack/react-query";
import type { AuthoringData } from "@/features/courses/authoring-types";
import { loadAuthoring } from "@/features/courses/authoring-api";
import { quizService } from "@/services/quiz.service";
import { courseService } from "@/services/course.service";
import type { QuizData } from "@/lib/contracts/quiz";
import type { SelectedQuizLocation } from "./quiz-configuration";
import { resolveQuizPosition } from "./quiz-location";

export async function loadQuizAuthoring(quiz: QuizData) {
  const data = await loadAuthoring(quiz.courseId, quiz.revisionId);
  if (!quiz.revisionId && data.revision) {
    const outline = await courseService.getCourseOutline(quiz.courseId);
    return { ...data, revision: null, outline };
  }
  return data;
}

export function useQuizLocation(
  quiz: QuizData | undefined,
  initial?: AuthoringData,
) {
  const context = useQuery({
    queryKey: ["quiz-course", quiz?.courseId, quiz?.revisionId ?? "current"],
    enabled: !!quiz,
    initialData:
      initial &&
      quiz &&
      initial.course.id === quiz.courseId &&
      (initial.revision?.id ?? null) === (quiz.revisionId ?? null)
        ? initial
        : undefined,
    queryFn: () => loadQuizAuthoring(quiz!),
  });
  const authoring = context.data;
  const revisionMatches =
    !!authoring &&
    (authoring.revision?.id ?? null) === (quiz?.revisionId ?? null);
  const position =
    quiz && authoring && revisionMatches
      ? resolveQuizPosition(quiz, authoring.outline)
      : null;
  const location: SelectedQuizLocation | null = quiz
    ? {
        courseId: quiz.courseId,
        courseTitle: authoring?.course.title ?? "Không tải được tên khóa học",
        chapterId: quiz.chapterId,
        chapterTitle: position?.chapter.title ?? "Chưa xác định được chương",
        placement: quiz.placement,
        lessonId: quiz.lessonId,
        lessonTitle: quiz.lessonId
          ? (position?.lesson?.title ?? "Chưa xác định được bài học")
          : null,
        revisionId: quiz.revisionId ?? null,
      }
    : null;
  return {
    ...context,
    location,
    revisionMatches,
    positionInherited: position?.inherited ?? false,
    positionMissing: !!authoring && !position,
  };
}

export function useQuizListLocation(quizId: string) {
  // The list does not contain revisionId; detail resolves the correct revision.
  const detail = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: () => quizService.get(quizId),
  });
  const context = useQuizLocation(detail.data);
  return { detail, context };
}
